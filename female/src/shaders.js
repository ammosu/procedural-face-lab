// ============================================================================
// shaders.js — GLSL：變形、光照、皮膚、眼球、後製
// ============================================================================
// 頭部與衣服共用的比例校正（CPU 端對應 main.js 的 propoJS）
const PROPO=/*glsl*/`uniform float uKid,uYng;
float softplus(float x){return .5*(x+sqrt(x*x+30.));}
// 整體比例校正：下半臉縮短、下頜與顱側收窄（眼睛所在區域保持不動，頸部漸變回原位）
vec3 propo(vec3 o){
 {vec2 d=vec2(abs(o.x)-32.,o.y);float m=(.165-.045*uKid)*exp(-pow(dot(d,d)/560.,1.5))*smoothstep(-24.,-4.,o.z);o.x+=(o.x<0.?-1.:1.)*d.x*m;o.y+=d.y*m;}   // 眼周放大
 float k=1.-uKid,ax=abs(o.x);
 if(uKid>0.){float jd=uJaw*17.*smoothstep(-66.,-96.,o.y)*smoothstep(-70.,-25.,o.z)*smoothstep(-150.,-120.,o.y),y0=o.y+jd;{float nx=o.x/10.,ny=(o.y+37.-9.*uKid)/8.,sx=o.x/5.,sy=(o.y+69.3-14.8*uKid)/5.;float na=o.x/17.,nb=(o.y+28.)/12.,nl=exp(-na*na*na*na-nb*nb)*smoothstep(8.,22.,o.z)*uKid;o.z-=nl*1.6;o.x*=1.-.07*nl;o.y+=2.9*nl+uKid*(2.6*exp(-nx*nx-ny*ny)*smoothstep(16.,36.,o.z+nl*1.6)+1.05*exp(-sx*sx-sy*sy)*smoothstep(5.,18.,o.z)*(1.-smoothstep(0.,.15,uJaw)));}o.y-=uKid*.187*min(softplus(-12.-y0),72.)*smoothstep(-150.,-84.,y0)-uKid*.29*min(softplus(-75.-y0),40.)*smoothstep(-148.,-108.,y0)*smoothstep(-108.,-58.,o.z);o.x*=1.-uKid*.22*smoothstep(-60.,-102.,y0)*smoothstep(-132.,-106.,y0)*smoothstep(-105.,-30.,o.z);o.y+=uKid*5.*smoothstep(-5.,-55.,o.z)*smoothstep(-68.,-100.,y0)*smoothstep(-148.,-108.,y0)*smoothstep(-108.,-58.,o.z);o.z-=uKid*4.*smoothstep(-74.,-90.,y0)*smoothstep(-140.,-110.,y0)*smoothstep(-40.,0.,o.z);{float cx=o.x/22.,cy=(y0+89.)/7.;o.z+=uKid*3.6*exp(-cx*cx-cy*cy)*smoothstep(-45.,-5.,o.z);}o.x-=sign(o.x)*uKid*-.3*smoothstep(18.,56.,ax)*smoothstep(-22.,-58.,y0)*smoothstep(-128.,-92.,y0);ax=abs(o.x);float t=ax/36.;t*=t;float jl=uJaw*17.*smoothstep(-55.,-63.,y0-jd)*(1.-smoothstep(-66.,-96.,y0-jd));float m=(y0+jl+57.)/13.,q=(y0+29.)/15.;o.x*=1.-uKid*(.23*exp(-t*t-m*m)+.225*exp(-t*t*4.-q*q))*smoothstep(-10.,8.,o.z);o.x*=1.+uKid*.21*smoothstep(72.,48.,ax)*smoothstep(-80.,-101.,o.y)*smoothstep(-150.,-104.,o.y)*smoothstep(-18.,-46.,o.z);ax=abs(o.x);}
 if(uYng>0.){float b=smoothstep(-52.,-38.,o.y)*smoothstep(-2.,-20.,o.y)*smoothstep(2.,12.,o.z),t=ax/23.;t*=t;o.x*=1.-uYng*.14*exp(-t*t)*b;
  t=ax/43.;t*=t;float m=(o.y+66.)/15.;o.x*=1.-uYng*.225*exp(-t*t-m*m)*smoothstep(-10.,8.,o.z);ax=abs(o.x);}
 if(uKid<1.){float sx=o.x/5.,sy=(o.y+69.3)/5.;o.y+=(1.-uKid)*.6*exp(-sx*sx-sy*sy)*smoothstep(5.,18.,o.z)*(1.-smoothstep(0.,.15,uJaw));}   // 唇縫中央的 V 形放平
 {float m=(o.y+71.)/16.;o.y-=2.2*(1.-uKid)*(1.-.4*uYng)*exp(-m*m)*smoothstep(-40.,5.,o.z)*smoothstep(58.,34.,ax);}
 {float t=ax/38.;t*=t;float m=(o.y+69.)/13.;o.x*=1.-.115*k*(1.-uYng)*exp(-t*t-m*m)*smoothstep(-10.,8.,o.z);ax=abs(o.x);}
 // 沿下顎角逐漸收窄，保留顴骨、下巴中央和頸部寬度。
 float taper=smoothstep(-100.,-67.,o.z)*smoothstep(14.,46.,ax)*smoothstep(-125.,-101.,o.y);
 float jawCurve=k*taper*smoothstep(-35.,-100.,o.y);
 o.x*=1.-.135*jawCurve;
 o.y+=4.8*jawCurve;
 ax=abs(o.x);
 o.x*=1.-.022*k*(1.-.5*uYng)*smoothstep(-28.,-88.,o.y)*smoothstep(-138.,-108.,o.y)*smoothstep(20.,50.,ax)*smoothstep(-85.,-50.,o.z);
 ax=abs(o.x);o.x*=1.-.075*(1.-.6*uKid)*smoothstep(-44.,-64.,o.y)*smoothstep(-130.,-96.,o.y)*smoothstep(-58.,-84.,o.z)*smoothstep(26.,48.,ax)*smoothstep(80.,68.,ax);   // 上段頸側收窄，讓下頜輪廓平順接到頸部
 // 顱頂收圓、下巴收窄
 o.x*=1.-(.066*k+.085*uKid)*smoothstep(60.,106.,o.y)-.055*k*(1.-.6*uYng)*smoothstep(-84.,-102.,o.y)*smoothstep(-136.,-114.,o.y)*smoothstep(-40.,-5.,o.z);ax=abs(o.x);
 if(k<=0.)return o;
 float lo=smoothstep(-6.,-34.,o.y),nk=smoothstep(-108.,-185.,o.y);
 float up=.052*(softplus(-10.-o.y));up=min(up,.052*98.)*(1.-nk);
 o.y+=up*k;
 float side=2.6*smoothstep(46.,74.,ax)*(1.-lo*.75);
 float w=.8*smoothstep(26.,66.,ax)*lo*(1.-smoothstep(-120.,-160.,o.y))-.045*ax*lo*smoothstep(46.,20.,ax)*smoothstep(-100.,-85.,o.y);
 o.x=sign(o.x)*(ax-w*k-side*k*(1.-nk));
 return o;}
`;
// 頂點變形：所有表情與物理互動都在這裡，以 58 歲靜止座標 r 計算權重，套用在目前年齡的位置 p
const DEFORM=/*glsl*/`
uniform vec3 uEyeC;uniform vec2 uBlink;uniform vec2 uGaze;uniform float uSquint,uRaise,uFrown,uJaw,uSmile,uPucker,uWide,uSneer,uBreath,uTime,uPuff,uMouthPress;
uniform vec4 uHeadQ;uniform vec3 uHeadT;uniform vec4 uPullC;uniform vec3 uPullD;uniform vec4 uWind;uniform vec4 uHit[4];uniform float uAsym,uBodyBreath;
${PROPO}
const vec3 NECK=vec3(0.,-118.,-82.);
float lidT(float lx){return clamp((lx+15.4)/28.3,0.,1.);}
float canthY(float t){return mix(-1.7,1.75,t);}
float lidUp(float lx){float t=lidT(lx);return canthY(t)+5.6*pow(max(sin(3.14159*pow(t,.88)),0.),.72)*(1.-.6*exp(-t*15.));}
float lidLo(float lx){float t=lidT(lx);return canthY(t)-5.*pow(max(sin(3.14159*pow(t,1.18)),0.),.85)*(1.-.45*exp(-t*15.));}
float lipLine(float x){float t=x/29.5;return -68.8-.6*exp(-x*x/30.)+.6*(exp(-(x-9.)*(x-9.)/60.)+exp(-(x+9.)*(x+9.)/60.))-1.35*t*t*t;}
float g2(vec2 d,vec2 s){d/=s;return exp(-dot(d,d));}
vec3 rotQ(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 rotX(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
float headW(vec3 r){float ax=abs(r.x),f=smoothstep(-66.,-22.,r.z)*smoothstep(-136.,-118.,r.y+.25*(r.z+20.));return smoothstep(mix(-160.,-146.,f),mix(-88.,-112.,f),r.y)*(1.-smoothstep(58.,88.,ax)*smoothstep(-90.,-122.,r.y))*(1.-.92*smoothstep(-88.,-116.,r.z)*smoothstep(-100.,-130.,r.y));}
float jawW(vec3 r){float ax=abs(r.x);float d=lipLine(min(ax,33.))-r.y;float tr=max(.35,(ax-27.5)*1.6);if(r.z<4.)tr=max(tr,(4.-r.z)*.6);float w=smoothstep(-tr,tr,d);float cs=pow(clamp(ax/28.6,0.,1.),4.)*exp(-d*d/170.)*smoothstep(0.,12.,r.z)*smoothstep(43.,30.,ax);w=mix(w,.5,cs);w*=smoothstep(-92.,-48.,r.z);w*=mix(1.,smoothstep(-150.,-116.,r.y+.3*min(r.z,0.)*.0),smoothstep(-10.,-40.,r.z)*.0+smoothstep(-112.,-118.,r.y));return w;}
// 嘴型：以靜止座標 r 計權重，在表情之前加到目前年齡的位置上（-1..1 的參數，見 main.js 的 PARAM）
// uMA=(嘴寬,上唇厚,下唇厚,唇峰) uMB=(嘴角高低,唇線弧度,人中深度,唇部前突) uMC=(唇珠,左右高低,左右唇厚差,左右位置) uMD=(左右嘴寬差,單側嘴角,唇縫深淺,唇緣清晰)
uniform vec4 uMA,uMB,uMC,uMD;
vec3 mouthShape(vec3 r){
 vec3 m=vec3(0.);float ax=abs(r.x);if(ax>62.||r.y>-34.||r.y<-104.||r.z<-24.)return m;
 float sd=r.x/sqrt(r.x*r.x+30.),t=clamp(ax/29.5,0.,1.),ll=lipLine(min(ax,33.)),dy=r.y-ll,fr=smoothstep(-24.,6.,r.z),wy=exp(-dy*dy/230.),k=1.-.28*uKid;
 float skin=smoothstep(8.,18.,r.z+.0148*ax*ax);                              // 只作用在唇的外側，口腔內壁留在原位
 m.x=r.x*(uMA.x*.14+sd*uMD.x*.055)*exp(-pow(ax/38.,4.))*wy*fr;                // 嘴寬
 // 上下唇厚度：唇縫不動，唇緣位移最大，再往外 9mm 淡出
 float hu=7.4*pow(max(1.-pow(t,1.9),0.),.8)+.35,hl=9.6*pow(max(1.-pow(t,2.1),0.),.85)+.35,q=max(dy,0.),p=max(-dy,0.);
 float au=clamp(uMA.y+sd*uMC.z*.5,-1.2,1.2)*.34,al=clamp(uMA.z-sd*uMC.z*.20,-1.2,1.2)*.30,ou=max(q-hu,0.)/9.,ol=max(p-hl,0.)/9.,full=smoothstep(33.,24.,ax);
 m.y+=skin*smoothstep(33.5,28.,ax)*(au*hu*smoothstep(0.,hu,q)*exp(-ou*ou)-al*hl*smoothstep(0.,hl,p)*exp(-ol*ol));
 {float a=(q-.55*hu)/(hu*.75),b=(p-.5*hl)/(hl*.75);m.z+=skin*full*(au*2.6*smoothstep(0.,1.5,q)*exp(-a*a)+al*3.2*smoothstep(0.,1.5,p)*exp(-b*b));}
 // 唇峰與唇緣稜線
 {float c=(ax-7.6)/4.6,d=ax/3.7,v=max(q-hu,0.)/5.5;m.y+=skin*uMA.w*7.4*(.21*exp(-c*c)-.23*exp(-d*d))*smoothstep(.15*hu,hu,q)*exp(-v*v);}
 {float a=(q-hu-.5)/1.15,b=(p-hl-.4)/1.3;m.z+=skin*full*uMD.w*(.42*exp(-a*a)*step(.001,q)+.26*exp(-b*b)*step(.001,p));}
 // 嘴角與唇線：上下唇一起移動，唇縫不會裂開
 {float c=(ax-30.)/12.,w=dy/13.;w=exp(-c*c-w*w)*fr;m.y+=(uMB.x*2.5+sd*uMD.y*1.1)*w;m.x+=sign(r.x)*max(uMB.x,0.)*.5*w;}
 {float c=ax/14.5,w=dy/12.;m.y-=uMB.y*1.45*exp(-c*c-w*w)*fr;}
 m.y+=uMC.y*.045*r.x*wy*smoothstep(56.,32.,ax)*fr;                            // 整條唇線的傾斜（1 = 兩角差約 2.6mm）
 {float c=ax/5.2,w=dy/5.,v=(dy-2.2)/2.6;c=exp(-c*c);m.y-=uMC.x*.75*c*exp(-w*w)*fr;m.z+=skin*uMC.x*1.15*c*exp(-v*v)*smoothstep(0.,1.2,dy);}   // 唇珠
 // 人中溝與兩側人中嵴
 {float c=ax/3.1,d=(ax-5.2)/2.4,w=(r.y+53.)/7.6;w=exp(-w*w)*fr;m.z+=uMB.z*w*(-1.05*exp(-c*c)+.62*exp(-d*d));}
 {float c=ax/25.,w=(r.y+69.)/14.;m.z+=uMB.w*2.3*exp(-c*c*c*c-w*w)*fr;}         // 唇部前突
 return m*k;}
vec3 deformFace(vec3 p,vec3 r){
 p+=mouthShape(r);
 float sd=r.x<0.?-1.:1.;vec3 a=vec3(abs(r.x),r.yz);vec3 o=p;o.x*=sd;       // 折到右半邊處理
 float front=smoothstep(-30.,5.,r.z);
 float bl=sd<0.?uBlink.x:uBlink.y;
 // --- 眉、額 ---
 float brow=g2(a.xy-vec2(27.,22.),vec2(25.,14.+(2.+13.*uKid+4.*uYng)*smoothstep(20.,34.,a.y)))*front,fore=smoothstep(14.,30.,a.y)*smoothstep(80.,40.,a.y)*front;
 float asym=uAsym*clamp(r.x/9.,-1.,1.);asym*=1.5-.5*abs(clamp(r.x/9.,-1.,1.));
 o.y+=(uRaise+asym*.6)*(brow*5.2+fore*2.0);
 float glab=g2(a.xy-vec2(12.,19.),vec2(13.,12.))*front;
 o.x-=uFrown*glab*3.6*smoothstep(0.,8.,a.x);o.y-=uFrown*(glab*4.2+brow*1.6);o.z+=uFrown*glab*1.1;o.y+=max(0.,min(uRaise,uFrown))*g2(a.xy-vec2(15.,20.),vec2(12.,14.))*front*13.;   // 皺眉肌＋額肌內側：悲傷時眉頭上提
 // --- 眼瞼：繞眼球中心旋轉 ---
 vec3 q=a-vec3(32.,0.,0.);float lx=q.x;
 if(abs(lx)<24.&&abs(q.y)<26.&&r.z>-10.){
  float up=lidUp(lx),lo=lidLo(lx),ctr=.5*(up+lo);float rr=sqrt(max(14.*14.-lx*lx,30.));
  float side=smoothstep(22.,14.5,abs(lx));
  float au=asin(clamp(up/rr,-1.,1.)),al=asin(clamp(lo/rr,-1.,1.));
  float gz=uGaze.y;                                                          // 視線上下時上瞼跟隨
  float close=clamp(bl+uSquint*.22,-.35,1.);
  vec3 e=o-uEyeC;
  if(q.y>ctr){float w=side*smoothstep(12.5,.6,q.y-up);w=mix(w,side*(.22*smoothstep(12.5,.6,q.y-up)+.78*smoothstep(7.4,.3,q.y-up)),clamp(bl,0.,1.));w*=clamp((q.y-ctr)/max(up-.6-ctr,.3),0.,1.);float A=mix(au-al,.69*smoothstep(18.,2.,abs(lx+.6)),smoothstep(.6,4.5,q.y-up)*clamp(bl,0.,1.));float ang=(A+.105*smoothstep(.55,1.,bl))*close*(1.-uSquint*.12)-gz*.55*(1.-clamp(bl,0.,1.));e=rotX(e,ang*w);
   float cb=clamp(bl,0.,1.),off=max(q.y-up,0.),R0=length(e),Rt=14.15+.05*off+.012*off*off,kw=cb*side*smoothstep(12.,3.5,off)*smoothstep(12.9,13.5,R0)*smoothstep(17.5,9.,abs(lx+.6))*(1.-.6*max(uYng,uKid));e*=mix(1.,Rt/R0,kw*.88);}
  else{float w=side*smoothstep(13.,.4,lo-q.y)*clamp((ctr-q.y)/max(ctr-lo-.6,.3),0.,1.);float ang=-(au-al)*(uSquint*.26+max(bl,0.)*.05)-gz*.28*(1.-clamp(bl,0.,1.));e=rotX(e,ang*w);}
  o=e+uEyeC;
 }
 // 擠眼：眼輪匝肌
 float orb=g2(q.xy-vec2(3.,-1.),vec2(24.,20.))*front;float orbR=smoothstep(8.,16.,length(q.xy));
 o.xy-=uSquint*orb*orbR*q.xy*vec2(.07,.10);o.z+=uSquint*g2(q.xy-vec2(2.,-17.),vec2(17.,7.))*2.0;
 // --- 口 ---
 float ll=lipLine(min(a.x,33.));float mw=smoothstep(36.,27.,a.x)*front;
 float dy=a.y-ll;float jw=jawW(r);
 float seal=mw*exp(-dy*dy/70.)*smoothstep(34.,29.5,a.x)*mix(1.,.62,smoothstep(20.,29.,a.x));seal*=mix(1.,smoothstep(0.,4.,abs(dy)),smoothstep(26.5,28.8,a.x));
 float isLow=step(dy,0.);
 float press=uMouthPress*(1.+.75*min(0.,min(uMA.y,uMA.z)));   // 薄唇抿嘴時少壓一點，唇縫才不會被吃掉

 o.y+=seal*mix(-.80,.86,isLow)*(1.+press*.9)*(1.-.0*uJaw);o.y+=seal*mix(-.34,.34,isLow)*smoothstep(0.,.02,uJaw)*smoothstep(.10,.04,uJaw);o.z-=press*seal*1.8;
 o.y+=isLow*smoothstep(0.,.3,uJaw)*1.1*exp(-a.x*a.x/40.)*exp(-dy*dy/50.)*front;
 // 微笑：口角外、上、後
 float cr=g2(a.xy-vec2(33.,-66.6),vec2(14.8,15.))*front;
 float smile=uSmile+asym*.35;
 o+=smile*cr*vec3(6.0,mix(7.2,5.8,uKid),mix(-3.6,-1.2,uKid));o.z+=smile*2.4*(1.-.8*uKid)*g2(a.xy-vec2(43.,-49.),vec2(9.,17.))*front;o.z-=smile*1.2*(1.-uKid)*g2(a.xy-vec2(33.,-50.),vec2(7.,15.))*front;
 o+=smile*g2(a.xy-vec2(38.,-28.),vec2(20.,13.))*front*vec3(1.5,5.4,3.5)*(1.+.42*smoothstep(.45,1.1,smile));
 o+=smoothstep(.45,1.1,smile)*g2(a.xy-vec2(34.,-13.),vec2(15.,5.5))*front*vec3(0.,1.3,1.5);   // 臥蠶與瞼袋被頰部推起
 {vec2 A=vec2(20.,-35.),D=vec2(24.,-32.);float h=dot(a.xy-A,D)/dot(D,D),ds=dot(a.xy-A,vec2(.8,.6))-3.2*sin(clamp(h,0.,1.)*3.1416);     // 法令溝：沿鼻翼→口角外側的弧線內摺，外側脂肪墊鼓起
  o.z+=max(smile,0.)*front*smoothstep(-.02,.25,h)*smoothstep(1.15,.42,h)*(1.-.6*uKid)*(-1.2*exp(-ds*ds/15.)+1.6*exp(-(ds-9.)*(ds-9.)/56.));}
 o.y+=smile*g2(a.xy-vec2(9.,-62.),vec2(16.,8.))*front*1.2;
 o.y+=smile*mix(5.2,2.9,smoothstep(.1,.35,uJaw))*pow(clamp(a.x/29.5,0.,1.),3.4)*exp(-dy*dy/110.)*smoothstep(44.,30.,a.x)*front;
 o.y+=(1.-isLow)*max(smile,0.)*smoothstep(.12,.40,uJaw)*(3.2*exp(-a.x*a.x/520.)+1.5*exp(-a.x*a.x/34.))*exp(-dy*dy/90.)*front;
 // 嘟嘴／拉寬
 float mr=g2(a.xy-vec2(0.,-68.6),vec2(28.,15.))*front;
 float mp=exp(-pow(a.x/35.,4.)-pow((a.y+68.6)/17.,2.))*front;o.x*=1.-uPucker*.40*mp+uWide*.10*mr;o.y+=uPucker*(a.y-ll)*.10*mp;o.z+=uPucker*(4.6+6.2*a.x*a.x/576.)*exp(-pow(a.x/27.,4.)-pow((a.y+68.6)/(a.y<-68.6?15.5:13.),2.))*front;
 o.y+=uSneer*(1.-.55*uKid)*g2(a.xy-vec2(14.,-46.),vec2(13.,18.))*front*4.4*(1.-isLow);
 // 鼓頰
 o+=uPuff*g2(a.xy-vec2(42.,-60.),vec2(17.,17.))*smoothstep(-45.,-5.,r.z)*vec3(5.,0.,3.4);
 // 下顎開合：繞顳顎關節
 float ja=uJaw*.25;vec3 jp=vec3(0.,-14.,-74.);vec3 jv=rotX(o-jp,ja)+jp;o=mix(o,jv,jw);
 o.x-=uJaw*jw*0.;
 o.x-=uJaw*g2(a.xy-vec2(42.,-60.),vec2(18.,22.))*front*2.2;
 o.x*=sd;
 // --- 捏臉：以游標處為中心的彈性位移 ---
 float pd=distance(r,uPullC.xyz)/uPullC.w;float pw=exp(-pd*pd*1.15)*mix(.06,1.,smoothstep(14.5,29.,length((a-vec3(32.,0.,2.))*vec3(.9,1.1,1.))));float k=1.-smoothstep(0.,2.6,pd);
 if(uPullC.w>1.&&abs(uPullC.x)<40.){float lo=step(uPullC.y,-69.3),jw=jawW(r),sep=smoothstep(0.,5.,lo>.5?-uPullD.y:uPullD.y)*smoothstep(40.,26.,abs(uPullC.x))*smoothstep(-106.,-86.,uPullC.y)*smoothstep(-50.,-58.,uPullC.y)*step(0.,uPullC.z);pw*=mix(1.,mix(.10,1.,lo>.5?jw:1.-jw),sep);}   // 拉一片唇時，另一片留在原位
 if(uPullC.w>1.)o+=uPullD*pw*mix(.4,1.,k);
 // 水擊／碰觸凹陷
 for(int i=0;i<4;i++){vec3 dd=r-uHit[i].xyz;float d2=dot(dd,dd);o-=normalize(vec3(r.x*.5,0.,30.))*uHit[i].w*exp(-d2/180.);}
 // 吹風機：臉頰波浪
 if(uWind.w>0.001){float soft=g2(a.xy-vec2(44.,-48.),vec2(20.,34.))*smoothstep(-65.,-15.,r.z)+.5*g2(a.xy-vec2(24.,-62.),vec2(16.,12.))*front;float ph=dot(r,vec3(.16,.11,.06))-uTime*34.;
  o+=uWind.w*soft*(uWind.xyz*2.6+normalize(vec3(r.x,0.,40.))*(sin(ph)*1.1+.5*sin(ph*1.7+1.3)));}
 return o;}
vec3 headXf(vec3 o,vec3 r){
 o=propo(o);
 float w=headW(r);
 // 些微左右不對稱，避免電腦對稱感
 float mb=(r.y+69.)/19.;mb=exp(-mb*mb)*smoothstep(-60.,0.,r.z);                // 口周：固定的不對稱在此淡出，改由 uMC、uMD 控制
 o.x+=(1.4*sin(r.y*.021+.6)+1.60*mb+1.5*uMC.w*mb*smoothstep(64.,34.,abs(r.x)))*smoothstep(-130.,-60.,r.y);o.y+=(.34*sin(r.x*.045+.4)+.002*r.x)*(1.-.92*mb)*smoothstep(-120.,-60.,r.y)*smoothstep(-60.,0.,r.z);
 {float fz=smoothstep(-60.,0.,r.z);vec2 bq=(r.xy-vec2(-30.,21.))/vec2(24.,11.),cq=(r.xy-vec2(34.,-50.))/vec2(16.,20.);float nq=(r.y+31.)/17.;
  o.y+=fz*(-1.1*exp(-dot(bq,bq)));o.x+=1.0*exp(-nq*nq)*smoothstep(8.,24.,r.z)+fz*.8*exp(-dot(cq,cq));}
 vec3 h;
 vec4 qh=normalize(vec4(uHeadQ.xyz*w,mix(1.,uHeadQ.w,w)));h=rotQ(qh,o-NECK)+NECK+uHeadT*w;
 h.z+=uBodyBreath*.9*smoothstep(-120.,-190.,r.y);h.y+=uBodyBreath*.5*(1.-w);
 return h;}
vec3 deform(vec3 p,vec3 r){return headXf(deformFace(p,r),r);}
void frame(vec3 n,out vec3 t,out vec3 b){float s=n.z>=0.?1.:-1.,a=-1./(s+n.z),c=n.x*n.y*a;t=vec3(1.+s*n.x*n.x*a,s*c,-s*n.x);b=vec3(c,s+n.y*n.y*a,-n.y);}
`;
const HEAD_VS=/*glsl*/`
layout(location=0)in vec3 aRest;layout(location=1)in vec3 aPA;layout(location=2)in vec3 aNA;layout(location=3)in vec2 aXA;layout(location=4)in vec3 aPB;layout(location=5)in vec3 aNB;layout(location=6)in vec2 aXB;layout(location=7)in vec3 aRN;
uniform float uMorph;uniform mat4 uVP;
#ifndef DEPTH
out vec3 vW,vN,vR,vRN,vT,vB;out vec2 vX;
#endif
${DEFORM}
void main(){vec3 p=mix(aPA,aPB,uMorph);vec3 w=deform(p,aRest);gl_Position=uVP*vec4(w,1.);
#ifndef DEPTH
 vec3 n=normalize(mix(aNA,aNB,uMorph)),t,b;
 vec3 t0,b0;frame(aRN,t0,b0);t=normalize(t0-n*dot(n,t0));b=cross(n,t);
 const float e=.35;vec3 dt=deform(p+t*e,aRest+t0*e)-w,db=deform(p+b*e,aRest+b0*e)-w;
 vW=w;vN=normalize(cross(dt,db));vT=dt/e;vB=db/e;vR=aRest;vRN=aRN;vX=mix(aXA,aXB,uMorph);
#endif
}`;
// 光照：四盞面光 + 環境。陰影：主光、輪廓光、手電筒
const LIGHT=/*glsl*/`
uniform vec3 uCam;uniform vec3 uLP[4];uniform vec3 uLC[4];uniform float uLR[4];uniform mat4 uSVP[3];uniform sampler2D uSM0,uSM1,uSM2;uniform vec3 uAmbU,uAmbD,uAmbF;uniform float uSoft,uFr;uniform vec4 uSNF[3];
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float linZ(float d,vec4 nf){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
vec2 vogel(int i,int n,float ph){float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.399963+ph;return r*vec2(cos(t),sin(t));}
// 回傳 (可見度, 穿透厚度)
vec2 shadowT(sampler2D m,mat4 M,vec4 nf,vec3 w,vec3 n,vec3 L,float size,float bias){
 vec3 wo=w+n*bias*(1.+2.2*(1.-abs(dot(n,L))));vec4 c=M*vec4(wo,1.);vec3 q=c.xyz/c.w*.5+.5;if(q.x<.0||q.y<.0||q.x>1.||q.y>1.)return vec2(1.,30.);
 if(c.w>nf.y-1.)return vec2(1.,30.);float z=c.w,ph=ign(gl_FragCoord.xy+uFr*5.588238)*6.2831853;float bs=0.,bn=0.;float th=0.;
 float sr=size*nf.z/z*.55;
 for(int i=0;i<10;i++){float d=linZ(textureLod(m,q.xy+vogel(i,10,ph)*sr,0.).r,nf);if(d<z-.35){bs+=d;bn++;}}
 vec4 ct=M*vec4(w-n*1.0,1.);vec2 qt=ct.xy/ct.w*.5+.5;for(int i=0;i<8;i++)th+=exp(-max(0.,ct.w-linZ(textureLod(m,qt+vogel(i,8,ph)*.010,0.).r,nf))*.22);th=-log(max(th*.125,1e-4))/.22;
 if(bn<.5)return vec2(1.,th);bs/=bn;
 float pr=clamp(size*(z-bs)/bs*nf.z/z,.00045,.03);float s=0.;
 for(int i=0;i<20;i++){float d=linZ(textureLod(m,q.xy+vogel(i,20,ph)*pr,0.).r,nf);s+=smoothstep(-.9,-.15,d-z);}
 return vec2(s/20.,th);}
vec2 lightVis(int i,vec3 w,vec3 n,vec3 L,float bias){if(i==0){vec2 s=shadowT(uSM0,uSVP[0],uSNF[0],w,n,L,uLR[0]*uSoft,bias);vec3 a=uLP[0]-vec3(0.,-20.,0.),b=uLP[0]-w;s.x*=min(pow(dot(a,a)/dot(b,b),1.25),1.6);return s;}if(i==1)return shadowT(uSM1,uSVP[1],uSNF[1],w,n,L,uLR[1]*uSoft,bias);if(i==3)return shadowT(uSM2,uSVP[2],uSNF[2],w,n,L,uLR[3],bias);return vec2(1.,30.);}
float D_ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float V_sm(float nl,float nv,float a){float a2=a*a;return .5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1e-5);}
float F_s(float f0,float vh){float k=clamp(1.-vh,0.,1.);return f0+(1.-f0)*k*k*k*k*k;}
vec3 ambient(vec3 n){return mix(uAmbD,uAmbU,n.y*.5+.5)+uAmbF*max(0.,n.z*.6+.4);}
`;
const NOISE=/*glsl*/`
uniform sampler3D uN3;
vec4 n3(vec3 p){return texture(uN3,p)*2.-1.;}
float fbm(vec3 p){return n3(p).r*.5+n3(p*2.03+.3).g*.25+n3(p*4.1+.7).b*.125+n3(p*8.3).a*.0625;}
// 雪粒：三種尺寸的球形顆粒，回傳 xyz=法線、w=覆蓋率
vec4 snowG(vec3 p,vec3 N,float amt);
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec4 snowG(vec3 p,vec3 N,float amt){vec3 nn=N;float w=0.;vec3 jt=vec3(sin(p.y*5.1+p.z*3.),sin(p.z*4.3+p.x*3.7),sin(p.x*4.9+p.y*2.9))*.07;
 for(int k=0;k<4;k++){float sc=k==0?.30:k==1?.46:k==2?.72:1.15;vec3 q=(p+jt)*sc+float(k)*7.3;vec3 c=floor(q);float h=h13(c+3.1);float on=step(1.-amt*(k==0?.30:k==1?.42:.5),h);
  if(on>0.){vec3 o=(vec3(h13(c+17.),h13(c+31.),h13(c+47.))-.5)*.36;vec3 d=fract(q)-.5-o;float R=.20+.13*h13(c+61.),l=length(d);float m=smoothstep(R,R*.62,l);if(m>w){w=m;nn=normalize(N*.55+d/R);}}}
 return vec4(nn,w);}
`;
const CLAY_FS=/*glsl*/`
in vec3 vW,vN,vR,vRN,vT,vB;in vec2 vX;layout(location=0)out vec4 o0;
${LIGHT}
void main(){vec3 n=normalize(vN),v=normalize(uCam-vW),c=ambient(n)*vX.x;
 for(int i=0;i<4;i++){vec3 L=uLP[i]-vW;float d=length(L);L/=d;float nl=dot(n,L);if(nl>0.&&dot(uLC[i],vec3(1.))>0.){float s=lightVis(i,vW,n,L,.5).x;vec3 h=normalize(L+v);c+=uLC[i]*s*nl*(.9+.35*D_ggx(max(dot(n,h),0.),.36)*.25);}}
 o0=vec4(c*vec3(.62,.62,.60),1.);}`;
const DEPTH_FS=`void main(){}`;
const REGION=/*glsl*/`
float lipTopF(float x){float t=clamp(x/29.5,0.,1.);return lipL(x)+7.4*pow(max(1.-pow(t,1.9),0.),.8)-1.7*exp(-x*x/13.);}
float lipBotF(float x){float t=clamp(x/29.5,0.,1.);return lipL(x)-9.6*pow(max(1.-pow(t,2.1),0.),.85)+.75*exp(-x*x/38.);}
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.));}
float gs(vec2 d,vec2 s){d/=s;return exp(-dot(d,d));}
`;
const LIPL=`float lipL(float x){float t=x/29.5;return -68.8-.6*exp(-x*x/30.)+.6*(exp(-(x-9.)*(x-9.)/60.)+exp(-(x+9.)*(x+9.)/60.))-1.35*t*t*t;}\n`;
// 與 hair.js 相同的髮際線（由同一張表產生）
const HAIRLINE_GLSL=`const vec2 HT[${HTH.length}]=vec2[](${HTH.map(([a,b])=>`vec2(${a.toFixed(1)},${b.toFixed(1)})`).join()});float hairY(float th){th=abs(th)*57.29578;for(int i=0;i<${HTH.length-1};i++)if(th<=HT[i+1].x){float t=(th-HT[i].x)/(HT[i+1].x-HT[i].x);return mix(HT[i].y,HT[i+1].y,t*t*(3.-2.*t)*.5+t*.5);}return -64.;}\n`;
const SKIN_FS=/*glsl*/`
in vec3 vW,vN,vR,vRN,vT,vB;in vec2 vX;
layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;
uniform sampler2D uDet,uWr,uCo;uniform mat4 uV;
uniform float uAge,uYoung,uOld,uChild,uTime;uniform float uFlush,uChill,uWet,uSweat,uFrost,uOil,uPoreAmt,uWrAmt,uSpec,uFreckle,uRed,uBeardD,uExprB,uExprA,uGray,uTrans,uDrip,uCrown,uJaw,uGlab;uniform vec4 uMD;uniform vec3 uTone;uniform vec4 uHitF[4];uniform vec4 uPullC;uniform float uPullF;uniform int uView,uView2;uniform float uWipe;
#define VW (gl_FragCoord.y>uWipe?uView:uView2)

${LIGHT}${NOISE}${ATLAS_GLSL}${LIPL}${REGION}${HAIRLINE_GLSL}
void frame(vec3 n,out vec3 t,out vec3 b){float s=n.z>=0.?1.:-1.,a=-1./(s+n.z),c=n.x*n.y*a;t=vec3(1.+s*n.x*n.x*a,s*c,-s*n.x);b=vec3(c,s+n.y*n.y*a,-n.y);}
vec4 gW;vec3 gTW;vec4 gWr;
const mat2 DR=mat2(.8480,.5299,-.5299,.8480)/${TILE_MM.toFixed(1)};
vec4 det(vec3 r){vec4 d=vec4(0.);if(gTW.z>.02)d+=gTW.z*texture(uDet,DR*r.xy);if(gTW.x>.02)d+=gTW.x*texture(uDet,DR*r.zy+.37);if(gTW.y>.02)d+=gTW.y*texture(uDet,DR*r.xz+.71);return d;}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// 水珠：靜止水滴 + 沿重力流動的水痕（回傳高度 mm，g 為遮罩）
float drops(vec3 r,out float m){m=0.;float h=0.;float am=uWet+uSweat;if(am<.01)return 0.;vec2 p=vec2(atan(r.x,r.z+75.)*96.,r.y);
 for(int k=0;k<3;k++){float s=k==0?1.5:k==1?2.9:5.6;vec2 q=p/s+float(k)*17.3;vec2 i=floor(q);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y);vec2 a=h22(g),b=h22(g+91.7);float on=step(b.x,(k==0?.26*am:k==1?.20*am:.16*uWet));if(on<.5)continue;vec2 d=(g+.2+.6*a-q);d.y*=mix(1.,.72,b.y);float R=(.14+.30*b.y*b.y);float l=length(d+.05*vec2(sin(d.y*9.+b.x*20.),cos(d.x*8.)))/R;float z=sqrt(max(1.-l*l,0.));if(z>0.){h=max(h,z*R*s*.40);m=max(m,smoothstep(0.,.25,z));}}}
 if(uWet>.02){float cs=7.5;float cx=floor(p.x/cs);for(int x=-1;x<=1;x++){float c=cx+float(x);vec2 a=h22(vec2(c,3.7)),b=h22(vec2(c,9.1));if(b.x>uWet*.62)continue;float sp=6.+14.*a.y;float yy=130.-mod(uTime*sp+a.x*320.,330.);float px=(c+.5)*cs+sin(r.y*.16+a.x*30.)*1.3+sin(r.y*.05+b.y*9.)*2.2;float dx=p.x-px,dy=p.y-yy;
  float hd=length(vec2(dx,dy*(dy>0.?.55:1.)))/(1.0+.7*b.y);float z=sqrt(max(1.-hd*hd,0.));h=max(h,z*.85);m=max(m,step(.05,z));float tr=exp(-dx*dx*2.6)*smoothstep(55.,0.,dy)*step(0.,dy);h=max(h,tr*.12);m=max(m,tr*.5);}}
 return h;}
float gCav,gLip,gDr,gCn=0.,gEar=1.;vec2 gDx,gDy;
float H(vec3 r,out float dm){vec4 d=det(r);vec4 w=textureGrad(uWr,atlasUV(r),gDx,gDy)*gEar;
 float gb=exp(-pow(abs(r.x)/17.,4.))*smoothstep(5.,11.,r.y)*smoothstep(39.,31.,r.y)*smoothstep(0.,10.,r.z);float eB=mix(uExprB,max(uGlab,0.),gb);w.rg*=1.+gb*min(uGlab,0.);float wr=w.r*uWrAmt*max(1.-uYoung,gLip*.7)*(1.-uOld*.35)+w.g*uOld*1.0*uWrAmt+(w.b*eB*(.9+.5*uOld)+w.a*uExprA*(.8+.5*uOld))*(1.-.55*uYoung)*(1.-.7*uChild);
 float h=d.r*gW.x+d.g*gW.y+d.b*gW.z+d.a*gW.w-wr*.68;gCav=wr;
 gDr=drops(r,dm);{float k=smoothstep(.45,.12,gTW.y)*(1.-smoothstep(60.,70.,abs(r.x))*smoothstep(-104.,-116.,r.y));gDr*=k;dm*=k;}return h;}
void main(){
 if(vR.y<-216.||abs(vR.x)>92.&&vR.y<-120.)discard;
 vec2 au0=atlasUV(vR);gDx=atlasUV(vR+dFdx(vR))-au0;gDy=atlasUV(vR+dFdy(vR))-au0;gDx.x=fract(gDx.x+.5)-.5;gDy.x=fract(gDy.x+.5)-.5;
 vec3 r=vR,a=vec3(abs(r.x),r.yz),rn=normalize(vRN);gTW=pow(abs(rn),vec3(5.));gTW/=gTW.x+gTW.y+gTW.z;
 float front=smoothstep(-25.,8.,r.z);
 vec4 nA=n3(r*.0021+.2),nB=n3(r*.0060+.5),nC=n3(r*.0174),nD=n3(r*.052);
 // ---- 區域遮罩 ----
 float nose=max(gs(a.xy-vec2(0.,-28.),vec2(17.,20.)),gs(a.xy-vec2(13.,-34.5),vec2(8.,8.)))*smoothstep(12.,22.,r.z);
 float cheek=gs(a.xy-vec2(40.,-32.),vec2(21.,19.))*smoothstep(-40.,-5.,r.z);
 float fore=smoothstep(12.,34.,r.y)*smoothstep(-40.,0.,r.z);
 float lt=mix(lipTopF(a.x),lipL(a.x),.02*uYoung),lb=mix(lipBotF(a.x),lipL(a.x),.02*uYoung);float edge=nC.r*.6+nD.g*.7;float le=1.-.45*uMD.w;float lip=smoothstep(-2.2*le,2.5*le,min(lt+edge-r.y,(r.y-lb+edge*1.6)*.46))*smoothstep(31.,28.,a.x+nD.r*.6)*smoothstep(4.,12.,r.z);
 vec2 eq=a.xy-vec2(32.,0.);float er=length(eq*vec2(.86,1.08));float eye3=length(a-vec3(32.,0.,0.));float lid=smoothstep(17.,10.,er)*front;float eyeZ=smoothstep(27.,13.,er)*front;
 float lashL=0.,carW=0.;float wetLid=smoothstep(14.05,13.35,eye3)*step(er,16.)*step(-8.,r.z);{float lx=a.x-32.,lt=clamp((lx+15.4)/28.3,0.,1.),cy=mix(-1.7,1.75,lt),lu=cy+5.6*pow(max(sin(3.14159*pow(lt,.88)),0.),.72)*(1.-.6*exp(-lt*15.)),ld=cy-5.*pow(max(sin(3.14159*pow(lt,1.18)),0.),.85)*(1.-.45*exp(-lt*15.));wetLid*=smoothstep(1.5,.7,max(r.y-lu,ld-1.05-r.y));wetLid=max(wetLid,carW=smoothstep(.5,-.3,max(r.y-lu,ld-1.2-r.y))*smoothstep(-6.5,-8.5,lx)*smoothstep(-16.4,-14.6,lx)*step(-8.,r.z));lashL=(exp(-pow((r.y-lu-.75)/.75,2.))*smoothstep(-15.,-8.,lx)+.30*exp(-pow((ld-r.y-1.9)/.6,2.))*smoothstep(-8.,4.,lx))*smoothstep(15.5,12.,abs(lx))*step(-8.,r.z);}                     // 瞼緣／淚阜
 float earw=(a.x-78.)*.868+(a.z+88.)*.497;float ear=max(smoothstep(24.,9.,vX.y)*smoothstep(66.,75.,a.x),smoothstep(-13.,-8.,earw)*smoothstep(1.12,.92,length(vec2((-(a.x-78.)*.497+(a.z+88.)*.868+4.+.12*(a.y+13.))/17.5,(a.y+14.)/34.))))*smoothstep(-62.,-56.,r.y)*smoothstep(35.,29.,r.y)*smoothstep(-55.,-66.,r.z);
 float mouthIn=step(-20.,r.z)*smoothstep(17.8,14.5,r.z+.0148*a.x*a.x)*smoothstep(5.,2.,abs(r.y+69.6))*step(a.x,29.6);mouthIn=max(mouthIn,step(a.x,27.)*step(r.z,13.)*step(-18.,r.z)*step(-92.,r.y)*step(r.y,-52.)*step(length(vec3(a.x/25.5,(r.y+70.6)/18.,(r.z+2.)/21.)),1.));
 mouthIn=max(mouthIn,smoothstep(1.3,.4,abs(r.y-lipL(a.x)))*smoothstep(28.2,26.4,r.z+.0148*a.x*a.x)*step(a.x,30.)*step(-8.,r.z)*smoothstep(15.,21.,a.x)*.95*smoothstep(.04,.18,uJaw));mouthIn*=mix(1.,smoothstep(29.3,26.4,a.x),smoothstep(.03,.12,uJaw)*step(2.,r.z));
 float nostril=smoothstep(3.,0.,length((a-vec3(9.2,-39.6,27.4))*vec3(.86,.62,.60))-2.2)*step(r.y,-34.4);
 float beard=smoothstep(-26.,-58.,r.y+nB.r*7.-.22*max(a.x-40.,0.))*(1.-smoothstep(-122.,-150.,r.y+nB.g*10.));
 beard*=1.-gs(a.xy-vec2(36.,-46.),vec2(15.,13.))*.9*front;beard*=1.-lip;beard*=smoothstep(-92.,-72.,r.z);beard*=1.-ear;
 float stache=gs(a.xy-vec2(14.,-53.),vec2(17.,8.))*front*(1.-lip);beard=max(beard,stache*.95);beard*=1.-.55*gs(a.xy-vec2(0.,-77.),vec2(7.,3.))*0.;beard*=uBeardD;
 float hth=atan(a.x,r.z+75.),hsl=(hairY(hth+.03)-hairY(hth-.03))/.06/82.;float scalp=smoothstep(-1.,13.,(r.y-hairY(hth))/sqrt(1.+hsl*hsl)+nC.g*3.+nD.r*3.)*(1.-ear)*smoothstep(-68.,-62.,r.y);
 float neck=smoothstep(-108.,-130.,r.y);
 // ---- 微觀高度 → 法線 ----
 float wB=1.+.4*nB.a;float oldR=.6+.7*uOld-.10*uYoung-.15*uChild;
 gW=vec4(mix(.040,.105,clamp(nose*.30+cheek*.9+fore*.55,0.,1.))*(1.-lid*.8)*(1.-ear*.35)*(1.-uChild*.05),
  .034*(1.+.5*eyeZ+.3*neck+.45*fore)*oldR,(.115-.075*nose+.07*cheek+.035*fore+.01*uOld)*oldR*(1.-lid),(.046+.060*eyeZ+.034*neck+.030*fore)*(1.-uYoung*.15)*oldR)*uPoreAmt*wB*(1.+.22*uYoung-.68*uChild);
 gW*=1.-max(.75*lip,.90*wetLid)-.0;gW*=(1.-mouthIn)*(1.-.52*ear);gLip=lip;
 gEar=(1.-ear)*(1.-.8*gs(a.xy-vec2(15.,3.),vec2(8.,17.))*smoothstep(.05,.40,gTW.x)*step(0.,r.z));
 float ps=max(length(dFdx(r)),length(dFdy(r)));float e=clamp(ps*.8,.045,.6);float mz=1.-smoothstep(.034,.105,ps);gW*=vec4(1.,1.+.5*mz,1.+.25*mz,1.+1.05*mz);   // 微距：皮溝與皮丘更立體
 vec3 t0,b0;frame(rn,t0,b0);
 float m0,m1;float h0=H(r,m0),d0=gDr;float cav=gCav;float hx=H(r+t0*e,m1),dx=gDr,hy=H(r+b0*e,m1);float dk=1.-smoothstep(42.,52.,abs(r.x))*smoothstep(-108.,-120.,r.y);m0*=dk;vec2 gd=clamp(vec2(dx-d0,gDr-d0)/e,-1.8,1.8)*dk;vec2 g=clamp(vec2(hx-h0,hy-h0)/e,-1.6,1.6);vec2 st=max(vec2(length(vT),length(vB)),1.);float lidS=lid*smoothstep(1.15,2.1,st.y)*step(0.,r.y);g/=st*mix(vec2(1.),st,lid);gd/=st;float mD=clamp(m0,0.,1.);
 // 嘴唇縱紋
 vec4 dd=det(r);
 if(lip>2.){vec3 q=vec3(r.x*.075+nB.r*.05,r.y*.010,r.z*.01);float s0=n3(q).g+.6*n3(q*2.3).b,s1=n3(q+vec3(.075*e,0,0)).g+.6*n3((q+vec3(.075*e,0,0))*2.3).b;g.x+=lip*clamp((s1-s0)/e*.13,-.3,.3)*(1.-uYoung*.4);}
 if(lidS>.01){vec3 q=vec3(r.x*.018+nC.r*.03,r.y*.16,.3);float dq=.16*e;float s0=n3(q).g+.5*n3(q*2.1).b,s1=n3(q+vec3(0,dq,0)).g+.5*n3((q+vec3(0,dq,0))*2.1).b;g.y+=lidS*clamp((s1-s0)/e*.10,-.16,.16)*(1.-.65*uYoung);}
 vec3 N=normalize(vN),T=normalize(vT-N*dot(N,vT)),B=normalize(cross(N,T));vec3 n=normalize(N-T*g.x-B*g.y),nW=normalize(N-T*(gd.x+g.x*.15)-B*(gd.y+g.y*.15));n=normalize(mix(n,normalize(N+T*gd.x*.75+B*gd.y*.75),mD));
 vec3 V=normalize(uCam-vW);if(dot(N,V)<0.){N=-N;n=-n;nW=-nW;}
 float bump=length(g);
 // ---- 色素 ----
 float seamL=exp(-pow((r.y-lipL(a.x)-.25)/1.5,2.))*smoothstep(30.5,27.,a.x)*smoothstep(4.,12.,r.z)*(1.-.9*smoothstep(.05,.26,uJaw)*smoothstep(31.,26.,a.x));
 vec4 co=textureGrad(uCo,atlasUV(r),gDx,gDy)*dk;
 float ao=clamp(vX.x,.02,1.);float rosy=uRed*(1.-.42*uYoung-.14*uChild);
 float hem=.38-.07*uYoung+rosy*(.54*cheek*(.75+.6*nB.r)+.33*nose*(.8+.4*nC.g)+.36*ear*(1.+1.5*nC.r+1.1*nD.g)+.34*gs(a.xy-vec2(0.,-94.),vec2(20.,13.))+.05*fore+.36*gs(a.xy-vec2(0.,-10.),vec2(11.,18.))+.16*gs(a.xy-vec2(14.,-54.),vec2(20.,9.)))+.10*lid*(1.-uYoung)+.12*neck;
 hem+=front*(1.-neck)*(.13*nA.g+.16*nB.b)*(1.-.40*uYoung-.15*uChild);hem+=(.10*nA.r+.12*nB.g+.21*nC.b+.19*nD.r+.14*n3(r*.15).g)*mix(.42,1.,front*(1.-neck))*(1.-.35*uYoung-.34*uChild);hem+=co.r*(1.-uYoung*.7)*1.0;hem+=uFlush*(cheek*1.0+nose*.9+ear*.9+.35*fore+.2);hem+=uChill*(nose*1.0+ear*1.1+cheek*.55)-uChill*.10;
 for(int i=0;i<4;i++){vec3 q=r-uHitF[i].xyz;hem+=uHitF[i].w*exp(-dot(q,q)/900.)*.28;}
 if(uPullF>.0){float pd=distance(r,uPullC.xyz)/max(uPullC.w,1.);hem+=uPullF*(.7*exp(-(pd-.55)*(pd-.55)*9.)-.8*exp(-pd*pd*7.));}
 hem*=1.-.22*uOld-.05*uChild;hem+=uOld*.16*smoothstep(.1,.7,nC.g*.6+nD.a*.6)*front;hem+=uChild*rosy*((1.05+.7*nB.r+.7*nC.g+.5*nD.r)*gs(a.xy-vec2(43.,-33.),vec2(17.,14.))*front+.40*nose+.55*gs(a.xy-vec2(0.,-16.),vec2(13.,16.))*front+.10);hem*=mix(.42,1.,smoothstep(.10,.44,uTone.g));hem*=1.-.55*scalp;hem*=1.-.34*eyeZ*(1.-uYoung);hem+=.16*cheek*front*(1.-uYoung)*(1.-uOld*.5)*uRed;hem=max(hem,.02);
 float mel=.26+front*(1.-neck)*(.22*nA.b+.26*nB.a)*(1.-.68*uYoung-.3*uChild)+(.10*nA.g+.13*nB.b+.24*nC.r+.24*nD.b+.18*n3(r*.11+.4).r)*(1.-.56*uYoung-.18*uChild)-.06*uChild;mel+=.13*eyeZ*(1.-uYoung)+.10*nose*(1.-uChild)+.15*fore+.17*neck*(1.-uYoung)*(1.+.8*nB.r)+.25*gs(eq-vec2(-4.,-9.),vec2(13.,6.))*front*(.5+.05*uOld);mel+=(co.g*uFreckle*(1.+uChild*(3.4*gs(a.xy-vec2(18.,-22.),vec2(30.,16.))-.4))+co.b*(uOld*1.7+.15*(1.-uYoung))*(.6+.4*nC.a))*(1.-lip)*(1.-nostril);mel=max(mel,0.);mel+=eyeZ*(.10*(1.-uYoung)-.06*uYoung)*smoothstep(4.,-3.,r.y);mel+=.10*front*(1.-uChild)*(1.-neck)+.10*uYoung+.03*uYoung*(1.-uChild);
 float upL=gs(a.xy-vec2(6.,-55.),vec2(24.,9.))*front*(1.-uYoung)*(1.-uChild);mel=mix(mel,min(mel,.46),upL*.85);   // 上唇皮膚不積色斑，避免看成鬍影
 vec3 alb=uTone*exp(-hem*vec3(.085,.66,.52))*exp(-max(mel,0.)*vec3(.36,.74,1.02));
 alb=mix(alb,alb*vec3(1.03,1.04,1.02),uOld);{float br=smoothstep(.05,.75,.5*nB.g+.7*nC.r+.55*nD.g+.35*n3(r*.13).b);alb*=mix(vec3(1.),vec3(.80,.66,.62),uOld*br*(.34+.38*front)*(1.-.6*neck)*(1.-.75*upL)*(1.-lip));}
 if(uChild>0.){float mt=.5*nB.r+.6*nC.g+.5*nD.r+(.9*nD.g+.7*n3(r*.13).r)*front*(1.-.45*fore);alb*=mix(vec3(1.),vec3(.905,.85,.79)*(1.+vec3(.08,.19,.24)*mt),uChild*(1.-lip));alb*=mix(vec3(1.),vec3(.90,.80,.80),uChild*(.75*gs(eq-vec2(-3.,-9.5),vec2(13.,5.))+.5*gs(eq-vec2(0.,8.5),vec2(14.,4.)))*front);}   // 兒童：膚色偏暖黃、有斑駁，不是均勻粉色
 alb*=mix(vec3(1.),vec3(.86,.76,.79),eyeZ*(.35+.65*lid)*(.35+.65*(1.-uYoung))*mix(1.,.10,smoothstep(-2.,6.,r.y)));alb=mix(alb,alb*vec3(1.13,1.27,1.30),max(lid,.85*eyeZ)*smoothstep(0.,5.,r.y)*(1.-smoothstep(13.,19.,r.y))*(1.-uYoung*.6));                    // 眼下偏紫
 alb=mix(alb,alb*vec3(1.01,1.01,.945),fore*(.55+.45*nB.r)*(1.-.5*uYoung));                                       // 額頭偏黃
 alb*=mix(vec3(1.),vec3(.90,.76,.80),gs(a.xy-vec2(0.,-31.),vec2(17.,12.))*smoothstep(14.,24.,r.z)*.75*(1.-uChild)*(1.-.5*uYoung));   // 鼻頭偏紫紅
 alb*=1.-co.a*.24*(1.-uYoung*.5)*(1.-ear);
 alb*=1.+.13*dd.r*gW.x/.1;alb*=mix(1.,.90+.16*dd.g,.7);
 alb*=1.-clamp(cav,0.,1.2)*vec3(.20,.30,.32);
 float sh=beard*(.60+.4*(1.-uChild));alb=mix(alb,alb*vec3(.54,.55,.58),sh*(.52+.30*uYoung*(1.-stache)*smoothstep(-70.,-92.,r.y)+.26*stache+.2*nB.g)*(1.-uChild));
 alb=mix(alb,alb*mix(vec3(.34,.33,.34),vec3(.47,.50,.53),clamp(uGray,0.,1.))*mix(vec3(1.),vec3(.26,.32,.38),.60*smoothstep(44.,32.,uAge)),scalp*uCrown*(1.-.38*smoothstep(22.,-6.,r.y)*smoothstep(-100.,-88.,r.z))*mix(mix(.85,.90,smoothstep(44.,32.,uAge)),mix(.45,.72,smoothstep(44.,32.,uAge)),smoothstep(20.,60.,r.y)*smoothstep(-70.,-15.,r.z))*(1.-.45*smoothstep(56.,88.,uAge)));
 {float bx=a.x-41.,by=r.y-(21.6-(bx<0.?.0088:.024)*bx*bx),bm=exp(-by*by/8.)*smoothstep(6.,25.,a.x)*smoothstep(59.,50.,a.x)*front*uCrown*(1.-.72*uChild)*(1.-.45*uOld)*(1.-.5*uYoung);alb*=1.-bm*vec3(.30,.31,.30)*(1.+.5*nD.r);}
 alb*=1.-vec3(.66,.72,.73)*min(lashL*(1.+1.7*uYoung),1.);
 {float lx=a.x-32.,lt=clamp((lx+15.4)/28.3,0.,1.),lu=mix(-1.7,1.75,lt)+5.6*pow(max(sin(3.14159*pow(lt,.88)),0.),.72)*(1.-.6*exp(-lt*15.));alb*=1.-vec3(.17,.25,.20)*smoothstep(-.5,.6,r.y-lu)*smoothstep(6.,2.2,r.y-lu)*smoothstep(17.,12.,abs(lx))*step(-8.,r.z)*(1.-.6*uYoung);if(uYoung>0.){float cu=r.y-lu-3.7-.05*lx,ce=smoothstep(16.5,11.,abs(lx+.5))*step(-8.,r.z)*uYoung;alb*=1.-vec3(.36,.48,.48)*exp(-cu*cu/.95)*ce;alb*=1.-vec3(.19,.27,.26)*smoothstep(-.6,.8,cu)*exp(-max(cu,0.)/4.5)*ce;}} // 上瞼板偏暗紅；年輕時雙眼皮摺線與眼窩
 {float ve=smoothstep(.12,.0,abs(n3(vec3(r.x*.022,r.y*.035,.6)+nC.rgb*.02).r));alb*=mix(vec3(1.),vec3(.80,.70,.73)-vec3(.07,.035,.0)*ve,lidS*(1.-.4*uYoung));} // 閉眼時薄皮透出紫灰與細血管
 // 嘴唇
 vec3 lc=uTone*mix(vec3(.29,.142,.196),vec3(.49,.255,.345),smoothstep(-1.5,2.8,lipL(a.x)-r.y))*(1.+.16*nC.g+.18*nD.b+.12*dd.g);lc=mix(lc,lc*vec3(.95,1.02,1.08),.5+.5*uOld);lc=mix(lc,uTone*mix(vec3(.56,.20,.25),vec3(.80,.295,.345),smoothstep(-1.2,2.,lipL(a.x)-r.y))*(1.+.12*nC.g+.10*dd.g),uChild*.85+.5*uYoung*(1.-uChild));lc=mix(lc,lc*vec3(.72,.80,1.0),uChill*.8);alb=mix(alb,lc,lip*(.86-.16*uOld)*smoothstep(31.5,26.5,a.x));alb*=1.-(.34+.20*uMD.z)*seamL;{vec2 cq=(a.xy-vec2(30.8,-70.4))/vec2(6.8,4.4);float cn=exp(-dot(cq,cq))*front*(1.-.25*uChild);alb*=1.-vec3(.34,.40,.40)*cn;}
 alb=mix(alb,vec3(.70,.385,.355)*(1.+.15*nD.r)*mix(vec3(.60,.52,.50),vec3(1.),smoothstep(.08,.46,uTone.g))*mix(vec3(1.),vec3(.98,.72,.70)*(1.+.25*n3(r*.16).g),carW),wetLid*.85);
 alb=mix(alb,vec3(.50,.13,.10)*mix(1.,.22,smoothstep(18.,24.,a.x)*smoothstep(.06,.25,uJaw)),mouthIn);alb=mix(alb,vec3(.16,.050,.036),nostril*.85);
 float wet=clamp(uWet+uSweat*.5,0.,1.);alb*=1.-.16*wet;{float ge=length(gd),lo=clamp(gd.y*1.1,-1.,1.);alb*=1.+mD*(.42*max(lo,0.)*smoothstep(1.7,.7,ge)-.20*max(-lo,0.)-.34*smoothstep(.95,1.6,ge));}   // 水珠像小透鏡：下緣內側聚光、上緣略暗、最外圈是接觸陰影
 // ---- 霜雪 ----
 float snw=0.;if(uFrost>.01){float up=smoothstep(.0,.75,N.y+.30*nC.r+.25*nD.g);float am=uFrost*up*(1.-lip)*(1.-wetLid)*(.35+.9*smoothstep(.3,.7,.5+.5*n3(r*.021).g));float rime=uFrost*up*.16*smoothstep(.35,.8,.5+.5*nD.r)*(1.-lip);vec4 sg=snowG(r,N,am);snw=sg.w;n=normalize(mix(n,sg.xyz,snw*.8));alb=mix(alb,vec3(.86,.89,.93),max(snw*.94,rime));}
 // ---- 光照 ----
 
 float occ=ao*mix(1.,.72,clamp(cav,0.,1.));occ*=1.-.40*mouthIn;{float open=smoothstep(13.5,19.5,r.z+.0148*a.x*a.x)*smoothstep(5.,1.5,abs(r.y-lipL(a.x)))*smoothstep(31.5,24.,a.x)*smoothstep(.05,.26,uJaw);occ=mix(occ,max(occ,.62),open);} // 烘焙遮蔽是閉口狀態：張口時唇內緣要重新受光
 occ*=1.-.86*nostril;
 {float g1=min(sg(a.xy,vec2(14.5,-5.),vec2(17.5,-18.)),sg(a.xy,vec2(17.5,-18.),vec2(21.5,-32.))),g2=min(sg(a.xy,vec2(21.5,-32.),vec2(29.5,-44.)),min(sg(a.xy,vec2(29.5,-44.),vec2(35.,-57.)),sg(a.xy,vec2(35.,-57.),vec2(36.5,-70.))));float gv=(.46*exp(-g1*g1/26.)+.42*exp(-g2*g2/22.)*smoothstep(-74.,-60.,r.y)*(1.+.3*nC.r))*front*(1.-.95*uYoung-.05*uChild);occ*=1.-.3*gv;alb*=1.-gv*mix(vec3(.86,.98,1.),vec3(.34,.44,.46),smoothstep(-6.,6.,r.x));}
 {float md=(1.-uYoung)*front;float es=gs(a.xy-vec2(13.2,8.5),vec2(5.2,7.5))*md*(r.x<0.?.60:.08)*smoothstep(0.,5.,a.x);alb*=1.-es*vec3(.92,1.,1.);alb*=1.+md*(vec3(.22,.27,.29)*gs(a.xy-vec2(43.,-29.),vec2(13.,12.))+vec3(.14,.26,.28)*gs(a.xy-vec2(32.,-12.),vec2(14.,5.)));}
  {float mm=(1.-uYoung)*front*(1.-uOld*.6);alb*=1.-mm*vec3(.15,.13,.13)*gs(r.xy-vec2(31.,50.),vec2(15.,15.));alb*=1.+mm*vec3(.24,.34,.38)*gs(r.xy-vec2(34.,13.),vec2(12.,5.));alb*=1.-mm*vec3(.13,.17,.18)*gs(a.xy-vec2(0.,-33.),vec2(9.,8.));alb*=1.+mm*vec3(.08,.12,.14)*gs(r.xy-vec2(-40.,-24.),vec2(17.,16.));alb*=1.-mm*lip*.13*smoothstep(-68.,-71.,r.y);}   // 眼頭眼窩壓暗、顴頰提亮
 occ*=1.-(.62+.24*uMD.z)*seamL;occ=mix(occ,occ*occ,ear*.8);{vec2 eu=vec2(-(a.x-78.)*.497+(a.z+88.)*.868-10.2,a.y+19.8)/vec2(3.4,5.2);float cn=.9*smoothstep(1.5,.0,length(eu))*step(60.,a.x)*smoothstep(-66.,-72.,r.z);gCn=cn;occ*=1.-.92*cn;alb*=1.-.35*cn;}vec3 aoC=pow(vec3(clamp(occ,0.,1.)),vec3(.82,1.12,1.18));
 float oil=clamp(uOil*(.55*eyeZ+nose*1.15+fore*.55+cheek*.40+.12)*(1.-.45*uChild+.12*uYoung)+.12*lip+.42*gs(a.xy-vec2(0.,-55.),vec2(5.5,8.))*front*(1.-lip)*(1.-.75*uChild),0.,1.);
 float rough=mix(.50,.30,oil)+.05*nC.a-.03*nD.a+.07*uChild;rough-=.06*gs(a.xy-vec2(0.,-31.),vec2(15.,11.))*smoothstep(14.,24.,r.z);rough=mix(rough,.29,wet*.85);rough=mix(rough,.36+.08*nD.g,lip*.85);rough=mix(rough,.17+.16*carW,max(wetLid,mouthIn));rough=mix(rough,.13,mD);rough+=scalp*.08+neck*.05+.10*lidS;
 // 以法線變異提高粗糙度，抑制鏡面閃爍
 vec3 nR=normalize(mix(n,nW,step(.05,mD)));vec3 dn=fwidth(nR);float var=min(dot(dn,dn)*.35,.18)*(1.-.8*mD);float al=clamp(sqrt(rough*rough*rough*rough+var*.6),.02,1.),al2=clamp(sqrt(al*al*2.6+.02),.05,1.);
 vec3 irr=ambient(n)*aoC,spec=vec3(0.);float nv=max(dot(nR,V),.03);
 vec3 Rv=reflect(-V,nR);
 float so=clamp(pow(nv+occ,1.4)-1.+occ,0.,1.)*mix(1.,.55,clamp(-dd.r*2.,0.,1.));
 rough-=.045*mz*(1.-lip);float sk=uSpec*(1.+.55*mz*(1.-max(lip,wetLid)))*(.036+.020*oil+.016*wet+.030*m0+.03*mD);
 float rimZ=.52*(gs(vec2(a.x-63.,r.y-48.),vec2(9.,25.))+.6*gs(vec2(a.x-56.,r.y+10.),vec2(12.,16.)))*(1.-.72*uYoung-.08*uChild);   // 太陽穴、顴骨外緣的油光
 for(int i=0;i<4;i++){if(dot(uLC[i],vec3(1.))<1e-4)continue;vec3 L=uLP[i]-vW;float dl=length(L);L/=dl;float NL=dot(N,L);vec3 nS=nR;if(i==1)nS=normalize(mix(N,nR,mix(mix(.32,.85,min(rimZ,1.)),1.,mD)));float nl=dot(n,L);
  vec2 sv=vec2(1.,30.);if(i!=2)sv=lightVis(i,vW,N,L,.45);if(i==1)sv.x*=(1.-.85*gs(a.xy-vec2(26.,-68.5),vec2(10.,5.5))*front)*(1.-.90*gs(a.xy-vec2(12.,-19.),vec2(11.,21.))*front)*(1.-.94*smoothstep(25.,15.,a.x)*smoothstep(-50.,-38.,r.y)*smoothstep(12.,-2.,r.y)*smoothstep(4.,14.,r.z));   // 鼻側的背光擦亮收斂
  float mic=mix(1.,smoothstep(-.02,.22,nl+.1),.6);
  // 終端線附近紅色滲透
  vec3 w=vec3(.092,.062,.050);vec3 dif=clamp((nl+w)/((1.+w)*(1.+w)),0.,1.);dif=mix(dif,vec3(max(nl,0.)),.35);
  float vis=sv.x*smoothstep(-.12,.10,NL+.06)*(1.-.78*mouthIn);vec3 visC=vec3(pow(vis,.90),vis,pow(vis,1.03));
  irr+=uLC[i]*dif*visC*mix(1.,occ,.35);
  float th=max(sv.y,vX.y*.8);if(i==2)th=vX.y;vec3 tr=exp(-th*th/vec3(46.,7.5,3.4))*.62+exp(-th/vec3(9.,2.2,1.2))*.38;tr=mix(tr.rrr,tr,.85)*(i==3?1.:.8);irr+=uLC[i]*tr*uTrans*(1.-gCn)*clamp(.35-NL,0.,1.)*(i==3?vec3(.46,.42,.32):vec3(.58,.36,.26))*(1.-wetLid)*(1.-.75*lip)*(1.-nostril)*(1.-.92*front*smoothstep(-74.,-79.,r.y)*smoothstep(-100.,-92.,r.y)*smoothstep(30.,20.,a.x))*(i==1?.11:i==3?1.35:.35);
  nl=mix(nl,dot(nR,L),mD);if(nl>0.){vec3 h=normalize(L+V);float nh=max(dot(nS,h),0.),vh=max(dot(V,h),0.);float sz=uLR[i]/dl*(i==1?.24:.42);float A=clamp(al+sz*.35,0.,1.),A2=clamp(al2+sz*.35,0.,1.);
   float D=.62*D_ggx(nh,A)*V_sm(nl,nv,A)*(al*al)/(A*A)*1.35+.38*D_ggx(nh,A2)*V_sm(nl,nv,A2);
   spec+=uLC[i]*3.14159*D*F_s(sk,vh)*nl*sv.x*so*mic*(i==1?(1.+1.5*rimZ)*(1.-.62*gs(vec2(a.x-52.,r.y+72.),vec2(24.,30.)))*(1.-.62*gs(a.xy-vec2(57.,-13.),vec2(16.,17.))*front)*(1.-.78*front*smoothstep(60.,46.,a.x)*smoothstep(30.,12.,r.y)*smoothstep(.45,.12,nv)):1.);}
 }
 // 環境鏡面
 float fr=F_s(sk,max(nv,.22*front));vec3 env=mix(uAmbD,uAmbU,smoothstep(-.3,.6,Rv.y))*1.6+uLC[2]*.35*smoothstep(.2,.9,dot(Rv,normalize(uLP[2])));{float ud=smoothstep(-66.,-98.,r.y)*smoothstep(.05,-.6,N.y);env*=1.-.88*ud;irr*=mix(vec3(1.),vec3(.99,.99,.99),ud*.8);irr+=uLC[0]*vec3(.012,.0100,.0092)*ud*uTone;}   // 頦下：掠射反光收斂，補上頸部皮膚的暖色反彈光
 spec+=env*fr*so*1.3;
 spec*=1.-.90*front*(1.-max(lip,mD))*smoothstep(.58,.20,max(dot(N,V),0.))*smoothstep(60.,46.,a.x);spec*=1.-.80*gs(vec2(a.x-54.,r.y+72.),vec2(24.,32.))*smoothstep(.62,.18,max(dot(N,V),0.));spec*=1.-.8*snw;spec*=1.-.60*smoothstep(-.5,1.2,r.y-lipL(a.x))*smoothstep(4.5,2.,r.y-lipTopF(a.x))*smoothstep(33.,29.,a.x)*smoothstep(4.,12.,r.z);spec*=1.-nostril;spec*=1.-.6*scalp*uCrown*smoothstep(50.,24.,uAge);spec*=1.-.55*mouthIn;{vec2 cq=vec2(a.x-29.6,r.y-lipL(a.x))/vec2(2.6,2.2);spec*=1.-.88*exp(-dot(cq,cq))*step(0.,r.z);}
 float sss=1.-.9*max(mouthIn,snw*.8);
 if(VW==1){vec3 cl=ambient(n)*occ;alb=vec3(.62,.62,.60);irr=irr*.0+vec3(dot(irr,vec3(.33)));spec*=.35;sss=0.;}
 if(VW==2){irr=vec3(1.);spec=vec3(0.);sss=0.;}
 if(VW==3){irr=n*.5+.5;alb=vec3(1.);spec=vec3(0.);sss=0.;}
 if(VW==4){alb=vec3(.85);spec=vec3(0.);}
 if(VW==5){vec3 q=r/5.,f=abs(fract(q-.5)-.5)/max(fwidth(q),1e-4);vec3 ln=clamp(1.15-f,0.,1.)*(1.-pow(abs(rn),vec3(6.)));q=r/20.;f=abs(fract(q-.5)-.5)/max(fwidth(q),1e-4);vec3 l2=clamp(1.6-f,0.,1.)*(1.-pow(abs(rn),vec3(6.)));float k=max(max(ln.x,max(ln.y,ln.z))*.35,max(l2.x,max(l2.y,l2.z)));irr=vec3(.012)+k*vec3(.75,.80,.86)*(.35+.65*max(dot(n,V),0.));alb=vec3(1.);spec=vec3(0.);sss=0.;}
 irr*=mix(vec3(1.),vec3(.20,.075,.05),gCn);sss*=1.-.9*gCn;spec*=1.-.8*gCn;
 if(!(dot(irr,vec3(1.))<200.))irr=vec3(0.);if(!(dot(spec,vec3(1.))<200.))spec=vec3(0.);
 o0=vec4(max(irr,0.),sss);o1=vec4(clamp(alb,0.,1.),1.);o2=vec4(clamp(spec,0.,20.),1.);
}`;
const EYE_VS=/*glsl*/`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform float uSide;uniform vec2 uGazeE;
${DEFORM}
#ifndef DEPTH
out vec3 vW,vL,vH;out mat3 vM;
#endif
void main(){vec3 l=aP;vec3 g=rotX(l,-uGazeE.y);float c=cos(uGazeE.x),s=sin(uGazeE.x);g=vec3(c*g.x+s*g.z,g.y,-s*g.x+c*g.z);vec3 ctr=vec3(uEyeC.x*uSide,uEyeC.yz);vec3 rr=vec3(32.*uSide,0.,4.);vec3 w=headXf(ctr+g,rr);gl_Position=uVP*vec4(w,1.);
#ifndef DEPTH
 vW=w;vL=l;vH=g;vec3 w0=headXf(ctr,rr);vM=mat3(headXf(ctr+vec3(1,0,0),rr)-w0,headXf(ctr+vec3(0,1,0),rr)-w0,headXf(ctr+vec3(0,0,1),rr)-w0);
#endif
}`;
const EYE_FS=/*glsl*/`
in vec3 vW,vL,vH;in mat3 vM;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;
uniform float uSide,uPupil,uIrisAge,uTear,uOld,uYoung,uChill,uKid;uniform vec2 uGazeE;uniform vec3 uIris;uniform vec2 uBlink;uniform vec2 uGaze;uniform float uSquint;uniform int uView,uView2;uniform float uWipe;
#define VW (gl_FragCoord.y>uWipe?uView:uView2)

${LIGHT}${NOISE}
float lidT(float lx){return clamp((lx+15.4)/28.3,0.,1.);}
float canthY(float t){return mix(-1.7,1.75,t);}
float lidUp(float lx){float t=lidT(lx);return canthY(t)+5.6*pow(max(sin(3.14159*pow(t,.88)),0.),.72)*(1.-.6*exp(-t*15.));}
float lidLo(float lx){float t=lidT(lx);return canthY(t)-5.*pow(max(sin(3.14159*pow(t,1.18)),0.),.85)*(1.-.45*exp(-t*15.));}
vec3 g2h(vec3 l){float c=cos(uGazeE.y),s=sin(-uGazeE.y);l=vec3(l.x,c*l.y-s*l.z,s*l.y+c*l.z);c=cos(uGazeE.x);s=sin(uGazeE.x);return vec3(c*l.x+s*l.z,l.y,-s*l.x+c*l.z);}
vec3 h2g(vec3 v){float c=cos(uGazeE.x),s=sin(uGazeE.x);v=vec3(c*v.x-s*v.z,v.y,s*v.x+c*v.z);c=cos(uGazeE.y);s=sin(uGazeE.y);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
float veins(vec3 p){float v=0.;for(int k=0;k<4;k++){float f=k==0?.013:k==1?.021:k==2?.034:.055;vec4 a=n3(p*f+float(k)*.31),b=n3(p*f*2.7+.6);float q=abs(a.r+b.g*.38+.1*float(k-1));v+=(k==0?.8:.55)*smoothstep(.040-.006*float(k),.0,q)*smoothstep(-.12,.5,a.b+.25*b.b);}return v;}
// 柔光箱在角膜上的反射：反射線與矩形燈面求交
float box(vec3 p,vec3 r,vec3 c,vec2 hs,float soft){vec3 n=normalize(vec3(0.,-30.,-40.)-c),u=normalize(cross(vec3(0,1,0),n)),v=cross(n,u);float d=dot(r,n);if(d>-.02)return 0.;float t=dot(c-p,n)/d;if(t<0.)return 0.;vec3 q=p+r*t-c;vec2 e=vec2(dot(q,u),dot(q,v));vec2 b=smoothstep(hs+soft,hs-soft,abs(e));float g=.75+.25*exp(-dot(e/hs,e/hs)*.8);return b.x*b.y*g;}
void main(){
 vec3 l=normalize(vL);float rxy=length(l.xy);float ang=acos(clamp(l.z,-1.,1.));float LIMB=.492*(1.+.13*uKid);
 float fwL=length(fwidth(l));vec3 V=normalize(uCam-vW);mat3 M=vM;vec3 vh=normalize(transpose(M)*V),vg=normalize(h2g(vh));
 // 角膜法線：曲率較大
 float cor=smoothstep(LIMB+.05,LIMB-.10,ang);vec3 cn=normalize(vec3(l.xy*12.3,l.z*12.3-5.6));
 vec4 nn=n3(vL*.05),n2=n3(vL*.16);vec3 scN=normalize(l+.018*nn.xyz+.012*n2.xyz);vec3 ng=normalize(mix(scN,cn,cor));
 vec3 N=normalize(M*g2h(ng)),Ns=normalize(M*g2h(l));
 // ---- 眼瞼遮蔽 ----
 vec3 e=vH*vec3(uSide,1.,1.);float rr=sqrt(max(14.*14.-e.x*e.x,30.));float up=lidUp(e.x),lo=lidLo(e.x);float au=asin(clamp(up/rr,-1.,1.)),al=asin(clamp(lo/rr,-1.,1.));float bl=uSide<0.?uBlink.x:uBlink.y;float cl=clamp(bl+uSquint*.22,-.35,1.);
 float dA=au-al,op=1.-clamp(bl,0.,1.);float eu=au-dA*cl*(1.-uSquint*.12)+uGaze.y*.55*op,el=al+dA*(uSquint*.26+max(bl,0.)*.05)+uGaze.y*.28*op;
 float ea=asin(clamp(e.y/length(e),-1.,1.));float du=eu-ea,dl=ea-el;
 float occ=smoothstep(-.02,.60,du)*.90+.10;occ*=mix(.62,1.,smoothstep(-.02,.16,dl));occ*=mix(.62,1.,smoothstep(16.,9.,abs(e.x-.0)))*1.;
 // ---- 鞏膜 ----
 float ve=veins(vL+vec3(uSide*40.,0,0))*smoothstep(LIMB+.0,LIMB+.22,ang);
 vec3 sc=vec3(.425,.350,.322)*(1.-.10*uOld*vec3(.4,.9,1.8));sc=mix(sc,vec3(.50,.15,.135),clamp(ve*(2.0+.3*uOld-.25*uYoung+.3*uChill),0.,.8));
 sc=mix(sc,vec3(.64,.33,.285),smoothstep(5.5,12.,-e.x+1.2*nn.g)*.92);sc=mix(sc,sc*vec3(1.,.86,.80),smoothstep(6.,13.,e.x)*.75);sc*=1.+.05*nn.r;
 // ---- 虹膜：折射視差 ----
 vec3 rf=refract(-vg,cn,1./1.336);float zI=12.3*cos(LIMB)-.55;vec3 pI=l*12.55;float t=(zI-pI.z)/min(rf.z,-.05)*mix(.22,1.,smoothstep(.05,.62,vg.z));vec2 q=(pI+rf*t).xy;float rad=length(q)/(12.38*sin(LIMB)),th=atan(q.y,q.x);{vec4 wq=n3(vec3(q*.075,.7)),wr=n3(vec3(q*.21,.2));th+=.05*wq.r+.010*wr.g;}
 float pu=uPupil;float ir=clamp((rad-pu)/(1.-pu),0.,1.);
 vec2 cd=vec2(cos(th),sin(th));vec4 f1=n3(vec3(cd*.62,ir*.055+uSide*.3)),f2=n3(vec3(cd*1.65,ir*.12+.4)),f3=n3(vec3(cd*5.6,ir*.20+.8)),f4=n3(vec3(q*.055,.3));
 vec4 f5=n3(vec3(cd*12.5,ir*.30+.2));float fib=clamp(.50+(.20*f2.r+.34*f3.g+.22*f3.b+.44*f5.r+.16*f1.b)*(.80+.55*n3(vec3(cd*3.1,ir*1.1)).g)+.16*n3(vec3(q*.24,.9)).b,.05,1.7);float crypt=smoothstep(.25,.7,f1.g*.7+f2.b*.6)*smoothstep(.12,.4,ir)*smoothstep(.95,.6,ir);
 float coll=.30+.09*f1.r+.09*f2.g+.10*f3.r+.05*f5.g;float fl=.5+.5*f3.g;float inner=smoothstep(coll+.30,coll-.06,ir-.16*fl*fl-.05*f5.r);
 vec3 c0=uIris,c1=uIris*vec3(.98,.66,.42)+vec3(.034,.013,.002)*smoothstep(.01,.06,uIris.g);vec3 ic=mix(c0*(.42+1.25*fib),c1*(.55+.95*fib),inner*.80);ic*=1.-.62*smoothstep(.30,.85,f3.r*.8+f5.b*.75)*smoothstep(1.,.45,ir);ic=mix(ic,c0*vec3(.50,.55,.62)*1.1,smoothstep(.55,1.,ir)*.55);
 ic*=1.+.30*exp(-pow((ir-coll)/.07,2.))*(.5+.5*f2.a);ic*=1.-.55*crypt;ic+=vec3(.13,.075,.03)*smoothstep(.0,.07,uIris.b)*smoothstep(.45,.75,f4.r*.8+f1.a*.5)*(1.-ir)*.35;
 ic*=1.-.35*pow(abs(sin(th*2.+ir*0.+f1.r)),14.)*0.;
 ic*=mix(.08,1.,smoothstep(1.02,.72,rad+.025*f1.r));ic*=smoothstep(pu-.012,pu+.05,rad+.012*f2.r);
 float arc=smoothstep(.80,.92,rad)*smoothstep(1.06,.95,rad)*uOld;ic=mix(ic,vec3(.36,.38,.38),arc*.5);
 float iris=smoothstep(1.075,.90,rad+.02*f1.g)*step(ang,LIMB+.2);iris*=smoothstep(LIMB+.06,LIMB-.03,ang);
 sc*=mix(vec3(.46,.44,.46),vec3(1.),smoothstep(LIMB-.05,LIMB+.10,ang));
 // ---- 光 ----
 vec3 irr=ambient(Ns)*occ,iL=irr*.9,spec=vec3(0.);float sv0=0.;
 for(int i=0;i<4;i++){if(dot(uLC[i],vec3(1.))<1e-4)continue;vec3 L=uLP[i]-vW;float dq=length(L);L/=dq;float nl=dot(Ns,L);float sv=i==2?1.:lightVis(i,vW,Ns,L,1.6).x;if(i==0)sv0=sv;float ov=mix(1.,occ,.8);
  vec3 dif=clamp((nl+vec3(.22,.12,.09))/1.3,0.,1.);irr+=uLC[i]*dif*sv*ov;
  // 虹膜受光：對側焦散
  vec3 Lg=normalize(h2g(normalize(transpose(M)*L)));float ca=max(0.,dot(normalize(vec3(q/5.85,.55)),normalize(vec3(-Lg.xy,.75))));iL+=uLC[i]*max(Lg.z,0.)*sv*ov*(.45+1.5*pow(ca,3.));
  vec3 h=normalize(L+V);float nh=max(dot(N,h),0.);if(i==1||i==3)spec+=uLC[i]*D_ggx(nh,i==3?.02:.045)*.0055*sv*step(0.,nl)*smoothstep(-.01,.05,du)*(i==3?.25:1.);
 }
 vec3 R=reflect(-V,N);float F=.021+.979*pow(clamp(1.-dot(N,V),0.,1.),5.);float lv=smoothstep(-.03,.10,du+.02*nn.g)*smoothstep(-.02,.03,dl)*smoothstep(13.2,10.,e.x);
 spec+=uLC[0]*box(vW,R,uLP[0],vec2(150.,178.),mix(95.,16.,cor))*F*vec3(15.5,16.6,18.6)*mix(1.,.42,smoothstep(.005,.016,fwL))*(1.-.80*smoothstep(.34,.06,du+.10*sin(e.x*2.7+1.))*smoothstep(.25,.75,.5+.5*sin(e.x*8.+3.*sin(e.x*1.9)+du*7.)))*lv*mix(.25,1.,sv0)*mix(.13,1.,cor);
 {vec3 gz=normalize(M*g2h(vec3(0.,0.,1.)));float ek=smoothstep(.90,.70,dot(gz,normalize(normalize(uLP[0]-vW)+V)));spec+=uLC[2]*box(vW,R,uLP[2]+vec3(0.,260.,0.)*ek,mix(vec2(150.,60.),vec2(215.,230.),ek),mix(95.,30.,cor))*F*mix(10.,170.,ek)*lv*mix(.08,1.,cor);}   // 主光照不到角膜的視角，由補光提供眼神光
 spec+=(mix(uAmbD,uAmbU,smoothstep(-.2,.6,R.y))*1.2)*F*lv*occ;
 {float mw=.030+.012*sin(e.x*.7+uSide),mn=exp(-pow((dl+.040)/(mw*.42),2.))*smoothstep(-13.,-9.5,e.x)*smoothstep(12.,8.,e.x)*uTear;float gl0=.25+.75*smoothstep(.2,.9,.5+.35*sin(e.x*.62+uSide*1.3+e.y*.2)+.3*nn.r);spec+=(uLC[0]*.55*sv0*max(0.,dot(normalize(Ns+vec3(0.,.8,0.)),normalize(uLP[0]-vW)))+uLC[2]*.16)*mn*gl0;}   // 下瞼緣淚液彎月面
 vec3 alb=mix(sc,vec3(0.),iris);
 if(VW==1){o0=vec4(vec3(dot(irr,vec3(.33)))*(iris>.5?(rad<pu?.05:.5):1.),0.);o1=vec4(.62,.62,.60,1.);o2=vec4(0.,0.,0.,1.);return;}
 if(VW==2){o0=vec4(1.,1.,1.,0.);o1=vec4(mix(sc,ic,iris),1.);o2=vec4(0.,0.,0.,1.);return;}
 if(VW==5){vec2 gq=vec2(atan(l.x,l.z),asin(l.y))*9.,gf=abs(fract(gq-.5)-.5)/max(fwidth(gq),1e-4);float gk=max(clamp(1.15-min(gf.x,gf.y),0.,1.)*.5,clamp(1.6-abs(ang-LIMB)/max(fwidth(ang),1e-4),0.,1.));o0=vec4(vec3(.012)+gk*vec3(.75,.80,.86),0.);o1=vec4(1.);o2=vec4(0.,0.,0.,1.);return;}
 if(VW==3){o0=vec4(N*.5+.5,0.);o1=vec4(1.);o2=vec4(0.,0.,0.,1.);return;}
 ic=mix(vec3(dot(ic,vec3(.3,.5,.2))),ic,mix(1.,.80,smoothstep(.004,.012,fwL)));iL*=mix(mix(.72,.42,smoothstep(.004,.012,fwL)),1.,smoothstep(-.02,.42,du));vec3 oo=ic*iL*iris*mix(1.75,1.18,smoothstep(.004,.012,fwL))+spec;if(!(dot(oo,vec3(1.))<300.))oo=vec3(0.);if(!(dot(irr,vec3(1.))<200.))irr=vec3(0.);
 o0=vec4(irr,.45*(1.-iris));o1=vec4(alb,1.);o2=vec4(clamp(oo,0.,25.),1.);
}`;
// ---- 後製 ----
const SSS_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC,uD;uniform vec2 uDir;uniform vec4 uNF;uniform float uW;uniform vec4 uK[21];
float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
void main(){vec4 c=texture(uC,vUv);if(c.a<.02){o=c;return;}float z=lz(texture(uD,vUv).r);float px=uW*uNF.z/z/3.*c.a;vec3 s=c.rgb*uK[0].rgb;
 for(int i=1;i<21;i++){vec2 u=vUv+uDir*uK[i].a*px;vec4 q=texture(uC,u);float zz=lz(texture(uD,u).r);float f=clamp(abs(zz-z)/(uW*.55),0.,1.);f=max(f*f,step(q.a,.02));s+=uK[i].rgb*mix(q.rgb,c.rgb,f);}
 s.r=max(s.r,.80*s.g*min(c.r/max(c.g,1e-4),1.6));o=vec4(s,c.a);}`;
const COMP_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uI,uA,uS,uD;uniform vec3 uBg;uniform float uAspect;uniform vec2 uBgO;
void main(){vec4 s=texture(uS,vUv);vec4 A=texture(uA,vUv);float cov=A.a;vec3 c=texture(uI,vUv).rgb*A.rgb/max(cov,.06)+s.rgb;vec2 p=(vUv-.5)*vec2(uAspect,1.)+uBgO;float g=exp(-dot(p-vec2(.10,-.05),p-vec2(.10,-.05))*2.2);vec3 bg=uBg*(.35+1.25*g);c=c+bg*(1.-cov);if(!(dot(c,vec3(1.))<1e4))c=vec3(0.);o=vec4(clamp(c,0.,60.),1.);}`;
const DOWN_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC;uniform vec2 uPx;uniform float uTh;void main(){vec3 s=vec3(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec3 c=min(texture(uC,vUv+(vec2(x,y)-1.5)*uPx).rgb,vec3(30.));s+=uTh>0.?c*smoothstep(uTh,uTh*2.5,max(c.r,max(c.g,c.b))):c;}o=vec4(s/16.,1.);}`;
const UP_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC;uniform vec2 uPx;void main(){vec3 s=texture(uC,vUv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=texture(uC,vUv+d*uPx).rgb*2.+texture(uC,vUv+vec2(i<2?d.x:0.,i<2?0.:d.x)*uPx*2.).rgb;}o=vec4(s/16.,1.);}`;
const DOF_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC,uD;uniform vec4 uNF;uniform float uFocus,uAp;uniform vec2 uPx;
float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}float coc(vec2 u){float d=texture(uD,u).r;float z=d>=1.?uFocus+520.:lz(d);return clamp(uAp*(z-uFocus)/z,-14.,14.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float c0=coc(vUv);vec3 s=texture(uC,vUv).rgb;float w=1.;float R=14.;float ph=ign(gl_FragCoord.xy)*6.283;if(uAp<.01){o=vec4(s,1.);return;}
 for(int i=0;i<40;i++){float r=sqrt((float(i)+.5)/40.)*R,a=float(i)*2.399963+ph;vec2 u=vUv+r*vec2(cos(a),sin(a))*uPx;float c=coc(u);float cc=c>c0?min(abs(c),abs(c0)*1.5+.4):abs(c);float k=smoothstep(r-1.2,r+1.2,cc)/max(1.,cc*cc*.35);s+=texture(uC,u).rgb*k;w+=k;}
 o=vec4(s/w,1.);}`;
const FINAL_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC,uB;uniform float uExp,uBloom,uGrain,uTime,uVig,uSharp,uSat,uCon,uTemp;uniform vec2 uPx;uniform float uWipe,uRH;
vec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);v=m*max(v,1e-6);v=clamp((log2(v)+12.47393)/(4.026069+12.47393),0.,1.);vec3 x2=v*v,x4=x2*x2;return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;}
vec3 agxE(vec3 v){const mat3 m=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return m*v;}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture(uC,vUv).rgb;vec3 n0=texture(uC,vUv+vec2(uPx.x,0)).rgb,n1=texture(uC,vUv-vec2(uPx.x,0)).rgb,n2=texture(uC,vUv+vec2(0,uPx.y)).rgb,n4=texture(uC,vUv-vec2(0,uPx.y)).rgb,bl=(n0+n1+n2+n4)*.25,mn=min(c,min(min(n0,n1),min(n2,n4))),mx=max(c,max(max(n0,n1),max(n2,n4)));float ct=dot(mx-mn,vec3(1.))/(dot(mx+mn,vec3(1.))+.02);c=clamp(c+(c-bl)*uSharp*1.6*(1.-.88*smoothstep(.10,.42,ct)),mn*.93,mx*1.05);
 {vec3 b=texture(uB,vUv).rgb;c+=mix(vec3(dot(b,vec3(.3,.5,.2))),b,.45)*uBloom;}vec2 d=vUv-.5;c*=1.-uVig*dot(d,d)*1.5;c*=uExp*vec3(1.+uTemp,1.,1.-uTemp);
 c=agx(c);float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(uCon));c=l+(c-l)*uSat;c=agxE(c);{float l2=dot(c,vec3(.2126,.7152,.0722)),sk=smoothstep(.0,.10,c.r-c.b);c.b+=.006*sk*smoothstep(.04,.3,l2);c=l2+(c-l2)*mix(1.,mix(.86,1.34,smoothstep(.10,.72,l2)),sk);c.g+=.010*sk*sk*sk*smoothstep(.02,.12,l2)*smoothstep(.62,.25,l2);}c=clamp(c,0.,1.);
 float g=h(gl_FragCoord.xy+fract(uTime*7.13)*517.)-.5+h(gl_FragCoord.xy*1.7+fract(uTime*3.7)*911.)-.5;c+=g*uGrain*(.35+.65*(1.-l));c+=(h(gl_FragCoord.yx)-.5)/255.;
 if(uWipe>0.){float d=abs(vUv.y-uWipe/uRH)*uRH;float ed=smoothstep(0.,.25,vUv.x)*smoothstep(1.,.75,vUv.x);c+=vec3(1.,.98,.94)*(smoothstep(1.6,.4,d)*.95+.10*exp(-d/9.))*ed;}
 o=vec4(c,1.);}`;
// 時間累積反鋸齒：由深度還原位置，依頭部姿態與相機重投影到上一幀，再以 3×3 鄰域的平均與標準差夾限，避免殘影
const TAA_FS=/*glsl*/`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC,uH,uD;uniform vec2 uPx,uTan;uniform float uTW;uniform vec2 uMo;uniform vec4 uNF,uQ,uQp;uniform vec3 uCam,uT,uTp;uniform mat4 uV,uVPp;
const vec3 NK=vec3(0.,-118.,-82.);vec3 rq(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
vec3 hist(vec2 u){vec2 sz=1./uPx,p=u*sz-.5,f=fract(p),b=floor(p)+.5;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;vec2 t0=(b-1.)*uPx,t3=(b+2.)*uPx,t=(b+w2/w12)*uPx;
 vec4 r=vec4(tm(max(texture(uH,vec2(t.x,t0.y)).rgb,0.)),1.)*w12.x*w0.y+vec4(tm(max(texture(uH,vec2(t0.x,t.y)).rgb,0.)),1.)*w0.x*w12.y+vec4(tm(max(texture(uH,t).rgb,0.)),1.)*w12.x*w12.y+vec4(tm(max(texture(uH,vec2(t3.x,t.y)).rgb,0.)),1.)*w3.x*w12.y+vec4(tm(max(texture(uH,vec2(t.x,t3.y)).rgb,0.)),1.)*w12.x*w3.y;return max(r.rgb/r.a,0.);}
void main(){vec3 c=tm(max(texture(uC,vUv).rgb,0.));if(uTW<.01){o=vec4(it(c),1.);return;}vec3 m=vec3(0.),s=vec3(0.);float d=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 u=vUv+vec2(x,y)*uPx;vec3 q=tm(max(texture(uC,u).rgb,0.));m+=q;s+=q*q;d=min(d,texture(uD,u).r);}
 m/=9.;s=sqrt(max(s/9.-m*m,0.));vec2 pu=vUv;float mv=0.,tw=uTW;
 if(d<1.){float z=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));vec3 v=vec3((vUv*2.-1.)*uTan,-1.)*z,p=uCam+transpose(mat3(uV))*v;vec3 l=rq(vec4(-uQ.xyz,uQ.w),p-NK-uT)+NK;float w=smoothstep(-155.,-90.,l.y+l.z*.12);
  tw*=exp(-.75*(uMo.x*smoothstep(-22.,-46.,l.y)*smoothstep(-150.,-125.,l.y)+uMo.y*smoothstep(-24.,-12.,l.y)*.8)*smoothstep(-75.,-45.,l.z)*smoothstep(78.,66.,abs(l.x)));
  if(w>0.){vec4 a=normalize(vec4(uQ.xyz*w,mix(1.,uQ.w,w))),b=normalize(vec4(uQp.xyz*w,mix(1.,uQp.w,w)));l=rq(vec4(-a.xyz,a.w),p-NK-uT*w);p=rq(b,l)+NK+uTp*w;}
  vec4 q=uVPp*vec4(p,1.);pu=q.xy/q.w*.5+.5;mv=length((pu-vUv)/uPx);}
 if(any(lessThan(pu,vec2(0.)))||any(greaterThan(pu,vec2(1.)))){o=vec4(it(c),1.);return;}
 float g=mix(2.2,1.15,min(mv*.45,1.));vec3 h=clamp(hist(pu),m-g*s-.004,m+g*s+.004);vec3 r=it(mix(c,h,tw*mix(1.,.86,min(mv*.12,1.))));if(!(dot(r,vec3(1.))<1e4))r=vec3(0.);o=vec4(r,1.);}`;
const COPY_FS=`in vec2 vUv;layout(location=0)out vec4 o;uniform sampler2D uC;void main(){vec4 c=texture(uC,vUv);if(!(dot(c.rgb,vec3(1.))<1e4)||!(c.a<=1.))c=vec4(0.,0.,0.,1.);o=vec4(clamp(c.rgb,0.,60.),c.a);}`;
