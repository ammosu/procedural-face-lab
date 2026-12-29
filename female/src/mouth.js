// ============================================================================
// mouth.js — 牙齒、牙齦、舌頭與眼瞼淚液邊緣
// ============================================================================
const MOUTH_VS=/*glsl*/`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aK;uniform mat4 uVP;uniform float uTongue,uGrow;
${DEFORM}
out vec3 vW,vN,vP;out vec4 vK;
void main(){vec3 p=aP;p.y-=2.6;float k=aK.x;float low=step(.5,k)*step(k,2.5)+step(3.5,k);
 if(k>1.5&&k<2.5){float f=smoothstep(-22.,12.,p.z);p.y+=uTongue*f*f*7.;p.z+=uTongue*f*2.;p.x*=1.-.12*uPucker*f;p.y+=3.4*smoothstep(-24.,-2.,p.z)*smoothstep(15.,2.,p.z)*smoothstep(.1,.6,uJaw);}
 if(low>.5)p.y+=smoothstep(.12,.55,uJaw)*(k>1.5&&k<2.5?2.3:3.6);
 p.x*=1.-uChildM();p.y=mix(p.y,-6.+(p.y+6.)*.782,uKid);p.z-=3.*uKid;{float fk=1.-.7*uKid;p.y+=mix(1.5,1.4,low)*fk;p.x*=1.-.11*fk;p.z+=(.9+4.2*smoothstep(.35,1.,uSmile)*(1.-low))*fk;}   // 跟著女性臉型上移、縮窄

 vec3 jp=vec3(0.,-14.,-74.);float ja=uJaw*.25;vec3 n=aN;if(low>.5){p=rotX(p-jp,ja)+jp;n=rotX(n,ja);}
 vec3 rr=vec3(0.,-68.,10.);vec3 w=headXf(p,rr);vN=rotQ(uHeadQ,n);vW=w;vP=aP;vK=aK;gl_Position=uVP*vec4(w,1.);}`.replace('1.-uChildM()','mix(1.,.93,1.-uGrow)');
const MOUTH_FS=/*glsl*/`in vec3 vW,vN,vP;in vec4 vK;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;uniform float uJaw,uOld,uYoung;uniform int uView,uView2;uniform float uWipe;
#define VW (gl_FragCoord.y>uWipe?uView:uView2)

${LIGHT}${NOISE}
void main(){vec3 n=normalize(vN),V=normalize(uCam-vW);if(dot(n,V)<0.)n=-n;float k=vK.x;vec4 a=n3(vP*.02),b=n3(vP*.09);vec3 alb;float ro=.13,sp=.085;
 if(k<1.5){float t=vK.y;alb=mix(vec3(.66,.57,.45),vec3(.75,.69,.60),t);alb=mix(alb,vec3(.52,.40,.24),uOld*.45*(1.-t));alb=mix(alb,vec3(.72,.70,.64),uYoung*.6);alb*=mix(vec3(1.03),vec3(.93,.87,.74),vK.w);alb*=1.+.10*a.r+.05*b.g;alb*=mix(1.,.34,smoothstep(9.,24.,abs(vP.x)));alb*=mix(vec3(.40,.27,.19),vec3(1.),smoothstep(.0,.17,1.-abs(vK.z)));alb*=mix(vec3(1.),vec3(.90,.80,.62),smoothstep(.45,.02,t)*(.6+.5*a.g));{float gv=n3(vec3(vP.x*.036+vK.w*3.,vP.y*.006,.4)).g;n=normalize(n+vec3(gv*.13,0.,0.)*smoothstep(.95,.5,t));alb*=1.-.07*smoothstep(.0,.8,n3(vec3(vP.x*.07,vP.y*.01,.8)).b);}alb=mix(alb,vec3(.40,.44,.47),smoothstep(.72,1.,t+.06*b.g)*.5);n=normalize(n+.05*b.xyz);}
 else if(k<2.5){alb=vec3(.52,.20,.17)*(1.+.2*b.r);alb=mix(alb,vec3(.56,.31,.27),smoothstep(-.1,.7,b.g+a.g)*.45)*.80;alb*=1.-.35*exp(-vP.x*vP.x/1.2);n=normalize(n+.22*n3(vP*.16).xyz);ro=.33;}
 else{alb=vec3(.50,.17,.15)*(1.+.15*b.r);n=normalize(n+.10*b.xyz);ro=.2;}
 float dep=smoothstep(-20.,16.,vP.z);float occ=mix(k>1.5&&k<2.5?.34:.22,1.,dep*dep)*smoothstep(0.,.35,uJaw+.12);vec3 irr=ambient(n)*2.4*occ,s=vec3(0.);
 for(int i=0;i<4;i++){if(dot(uLC[i],vec3(1.))<1e-4)continue;vec3 L=normalize(uLP[i]-vW);float nl=dot(n,L);float vs=i==2?occ:lightVis(i,vW,n,L,.5).x;vs=max(vs,(k<1.5?.55:.62)*dep*smoothstep(.05,.4,uJaw))*mix(.35,1.,dep);irr+=uLC[i]*max(nl*.85+.15,0.)*vs;if(nl>0.){vec3 h=normalize(L+V);s+=uLC[i]*D_ggx(max(dot(n,h),0.),ro)*V_sm(nl,max(dot(n,V),.05),ro)*sp*nl*vs*2.;}}
 if(k<1.5)irr*=vec3(1.26,1.24,1.24);if(VW==1){alb=vec3(.6);s*=0.;}if(VW==2){irr=vec3(1.);s*=0.;}if(VW==5){irr=vec3(.012);alb=vec3(1.);s*=0.;}
 irr*=smoothstep(.04,.13,uJaw);s*=smoothstep(.04,.13,uJaw);if(VW==2)alb*=smoothstep(.04,.13,uJaw);   // 唇縫只剩細線時牙齒不受光；牙齒（k<1.5）不套用皮膚散射，兩者都是為了避免唇縫透出藍綠色
 o0=vec4(irr,k<1.5?.012:.5);o1=vec4(alb,1.);o2=vec4(min(s,vec3(6.)),1.);}`;
const TEAR_VS=/*glsl*/`layout(location=0)in vec4 aP;uniform mat4 uVP;
${DEFORM}
out vec3 vW,vN;void main(){float a=aP.w;vec3 r=vec3(aP.xyz);float sd=sign(r.x);float lx=abs(r.x)-32.;vec3 c=vec3(sd*32.,0.,0.);
 vec3 w=deform(r,r),e=deform(c,vec3(sd*32.,0.,4.));vec3 o=normalize(w-e);vec3 t=normalize(cross(vec3(0,1,0),o)),u=cross(o,t);vec3 n=cos(a)*o+sin(a)*u;float R=.42;vW=e+o*12.32+n*R*vec3(1.,1.2,1.);vN=n;gl_Position=uVP*vec4(vW,1.);}`;
const TEAR_FS=/*glsl*/`in vec3 vW,vN;layout(location=0)out vec4 o;${LIGHT}
void main(){vec3 n=normalize(vN),V=normalize(uCam-vW);vec3 s=vec3(0.);float nv=max(dot(n,V),0.);for(int i=0;i<4;i++){if(dot(uLC[i],vec3(1.))<1e-4)continue;vec3 L=normalize(uLP[i]-vW);vec3 h=normalize(L+V);float ro=i==0?.16:.10;float vs=i==2?1.:lightVis(i,vW,n,L,1.2).x;s+=uLC[i]*D_ggx(max(dot(n,h),0.),ro)*.045*vs*step(0.,dot(n,L));}
 o=vec4(min(s,vec3(5.)),1.);}`;
class Mouth{
 static progs(){return{p:new Prog('mouth',MOUTH_VS,MOUTH_FS),tp:new Prog('tear',TEAR_VS,TEAR_FS)};}
 constructor(){const P=[],N=[],K=[],I=[];
  const grid=(nu,nv,f,kf)=>{const b=P.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=f(i/nu,j/nv);P.push(...p);const e=1e-3,a=f(Math.min(1,i/nu+e),j/nv),a0=f(Math.max(0,i/nu-e),j/nv),c=f(i/nu,Math.min(1,j/nv+e)),c0=f(i/nu,Math.max(0,j/nv-e));N.push(...V3.norm(V3.cross(V3.sub(a,a0),V3.sub(c,c0))));K.push(...kf(i/nu,j/nv));}
   for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=b+j*(nu+1)+i;I.push(q,q+1,q+nu+1,q+1,q+nu+2,q+nu+1);}};
  const r=rng(77);const arch=(s,front,wd)=>{ // 弧長 s → 位置與切線
   let x=0,z=front,acc=0;const sg=Math.sign(s)||1;s=Math.abs(s);while(acc<s){const nx=x+.1,nz=front-nx*nx*wd-nx**4*4.2e-5;acc+=Math.hypot(nx-x,nz-z);x=nx;z=nz;}const t=V3.norm([1,0,-2*x*wd-x**3*16.8e-5]);return{p:[sg*x,0,z],t:[t[0],0,sg*t[2]]};};
  const UW=[8.6,6.8,7.8,7,6.8,9.5,9],UH=[10.2,8.8,9.8,8.2,7.6,7,6.6],LW=[5.4,6,6.9,7,7.1,10,9.8],LH=[8.6,8.8,9.8,8.2,7.6,7,6.6];
  for(const up of[1,0])for(const sd of[-1,1]){let s=0;for(let k=0;k<7;k++){const w=(up?UW:LW)[k],h=(up?UH:LH)[k];const c=arch(sd*(s+w/2),up?18.6:16.6,up?.024:.028);s+=w-.12;const nx=[c.t[2]*-1,0,c.t[0]];const out=[-c.t[2],0,c.t[0]];const tz=(r()-.5)*.5,ty=(r()-.5)*.6,rot=(r()-.5)*.09;const tn=r();const th=k<2?2.3:k<3?3:4.4;
   const y0=up?-67.9+[0,.55,.0,.6,1.1,1.6,2.0][k]+ty*.35:-68.4-[0,0,-.2,.3,.7,1,1.2][k]+ty*.7;grid(30,18,(u,v0)=>{const a=u*2*Math.PI,cl=Math.max(.02,Math.min(1,v0*18)),v=Math.max(0,(v0*18-1)/17),q=Math.pow(v,1.55);const taper=up?mix(1,.80,Math.pow(q,1.4)):mix(1,.80,q);const edge=Math.min(1,Math.pow(Math.sin(Math.min(1,(q+.012)*7.5)*Math.PI/2),.5));const ca=Math.cos(a),sa=Math.sin(a),e=.74;const X=Math.sign(ca)*Math.pow(Math.abs(ca),e)*w*.505*taper*mix(.66,1,edge)*cl,Z=Math.sign(sa)*Math.pow(Math.abs(sa),.8)*th*mix(.35,1,Math.pow(q,.5)+.1)*edge*cl+(up?-1:-.6)*q*1.4+.55*Math.sin(Math.PI*Math.min(1,q*1.5))*Math.max(0,sa)*cl;const Y=(up?1:-1)*(q*h+(k<1?.95:k<2?1.5:k===2?1.7:1.2)*(ca*sd>0?1.25:.7)*Math.pow(Math.abs(ca),2.6)*Math.min(1,edge*1.0)*Math.pow(1-q,5)*cl);const x2=X*Math.cos(rot)-Z*Math.sin(rot),z2=X*Math.sin(rot)+Z*Math.cos(rot);
     return[c.p[0]+c.t[0]*x2+out[0]*z2,y0+Y,c.p[2]+c.t[2]*x2+out[2]*(z2+tz)];},(u,v)=>[up?0:1,1-Math.pow(Math.max(0,(v*18-1)/17),1.55),Math.cos(u*2*Math.PI),(k===2?.45:0)+tn*.45]);}
   }
  // 牙齦
  for(const up of[1,0])grid(80,10,(u,v)=>{const s=(u-.5)*86,c=arch(s,up?18.4:16.4,up?.024:.028),out=[-c.t[2],0,c.t[0]],a=v*Math.PI*2;const sc=1.1*Math.abs(Math.sin(s*.42));const R=3.0;const y=(up?-59.0:-76.6)+(up?-1:1)*(1-sc)*.9;return[c.p[0]+out[0]*(Math.cos(a)*R-1.2),y+Math.sin(a)*(up?5.2:4.6)+(up?1:-1)*3.2,c.p[2]+out[2]*(Math.cos(a)*R-1.2)];},()=>[up?3:4,0,0,0]);
  // 舌
  grid(40,40,(u,v)=>{const a=u*2*Math.PI,t=v;const z=mix(-22,13.6,Math.sin(t*Math.PI/2)),R=Math.pow(Math.max(0,1-Math.pow(t,5)),.5);const x=Math.cos(a)*15.5*R*mix(1.1,.86,t);let y=-76+Math.sin(a)*5.4*R+2.2*Math.sin(t*2.4);if(Math.sin(a)>0)y-=1.5*Math.exp(-x*x/9)*R;return[x,y,z];},()=>[2,0,0,0]);
  const v=this.v=gl.createVertexArray();gl.bindVertexArray(v);[[P,3],[N,3],[K,4]].forEach(([d,n],i)=>{vbo(new Float32Array(d));gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0);});const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);this.n=I.length;
  // 下眼瞼淚液
  const T=[],TI=[];for(const s of[-1,1]){const b=T.length/4,n=56,m=7;for(let i=0;i<=n;i++){const u=.07+.90*i/n,lx=mix(EYE.xi,EYE.xo,u),y=lidLo(lx)+.05,z=Math.sqrt(Math.max(EYE.r**2-lx*lx-y*y,3));for(let j=0;j<=m;j++)T.push(s*(32+lx),y,z,-1.5+3*j/m);}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=b+i*(m+1)+j;TI.push(q,q+1,q+m+1,q+1,q+m+2,q+m+1);}}
  this.tv=gl.createVertexArray();gl.bindVertexArray(this.tv);vbo(new Float32Array(T));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);const tb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,tb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(TI),gl.STATIC_DRAW);this.tn=TI.length;gl.bindVertexArray(null);
  Object.assign(this,Mouth.progs());}
 draw(U){if(U.uJaw<.045&&U.uPucker<.3)return;this.p.use({uTongue:0,...U});gl.bindVertexArray(this.v);gl.drawElements(gl.TRIANGLES,this.n,gl.UNSIGNED_INT,0);}
 tear(U){ // 加法混合，畫在合成後的影像（深度測試）
  this.tp.use(U);gl.bindVertexArray(this.tv);gl.drawElements(gl.TRIANGLES,this.tn,gl.UNSIGNED_SHORT,0);}
}
