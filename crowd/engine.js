'use strict';
// 耳部特寫投影，數值與 bake 時的相機共用 ear-camera.json
const fl=x=>Number(x).toFixed(6)
const EARVIEW=`vec2 earView(vec3 p,int k){
 float s=p.x<0.?-1.:1.,a=s*(k==0?${fl(EARCAM.yaw[0])}:${fl(EARCAM.yaw[1])}),c=cos(a),n=sin(a);
 vec3 d=p-vec3(s*${fl(EARCAM.x)},${fl(EARCAM.y)},${fl(EARCAM.z)});
 float f=${fl(EARCAM.dist)}/(${fl(EARCAM.dist)}-n*d.x-c*d.z);
 vec2 uv=clamp(.5+vec2((c*d.x-n*d.z)/${fl(EARCAM.w)},-d.y/${fl(EARCAM.h)})*f,.006,.994);
 vec4 r=k==0?(s<0.?${EARCAM.rect.map(r=>'vec4('+r.map(v=>fl(v/1024))+')').join(':').replace(/^([^:]*):([^:]*):([^:]*):([^:]*)$/,'$1:$2):(s<0.?$3:$4)')};
 return r.xy+uv*r.zw;}`;
const vs=`#version 300 es
precision highp float;
precision highp isampler2D;
uniform isampler2D geo;
uniform vec2 grid,screen,aim;
uniform float tm,angle,dip,zoom;
uniform int focus,first,mode,hover;
uniform int vcount,bankOffset,earCount;
out vec4 earUV;
out vec2 earMix;
${EARVIEW}
flat out int cloth;
out vec3 fabric;
out float glow;
const vec3 profiles[14]=vec3[14](
 vec3(42,-129,57),vec3(73,-131,80),vec3(76,-137,83),vec3(77,-153,86),
 vec3(80,-155,85),vec3(105,-167,99),vec3(154,-182,125),vec3(190,-195,130),
 vec3(210,-211,132),vec3(224,-239,139),vec3(243,-294,143),vec3(253,-352,143),
 vec3(265,-432,131),vec3(257,-520,124));
const vec3 colors[7]=vec3[7](vec3(.16,.35,.36),vec3(.45,.23,.19),vec3(.215,.27,.38),vec3(.54,.43,.30),vec3(.19,.205,.23),vec3(.32,.36,.225),vec3(.34,.25,.34));
out vec3 original,world;
out float closed;
flat out float layer;
out vec2 cell;
void main(){
 int id=focus<0?gl_InstanceID:focus;
 float i=float(id),seed=i+float(first)+1.;
 layer=i+float(bankOffset);
 vec3 p=vec3(texelFetch(geo,ivec2(gl_VertexID%128+((id+bankOffset)%2)*128,((id+bankOffset)/2)*176+gl_VertexID/128),0).rgb)*.01;
 earMix=vec2(0);earUV=vec4(earView(p,0),earView(p,1)); // 鄰接頂點也需正確座標，內插才不會跳接
 if(gl_VertexID<earCount){
  int e=texelFetch(geo,ivec2(gl_VertexID%128+((id+bankOffset)%2)*128,((id+bankOffset)/2)*176+gl_VertexID/128),0).a;
  earMix=vec2(e/128,e%128)/127.;
 }
 cloth=gl_VertexID>=vcount+896?2:int(gl_VertexID>=vcount);
 if(cloth==2){
  // 前緣從太陽穴向耳後收，髮尾長度和波浪隨角色編號變化。
  int j=gl_VertexID-vcount-896;
  float t=float(j/65)/32.,u=float(j%65)/64.;
  float len=216.+42.*sin(seed*17.);
  float th=(u-.5)*(4.35-.65*smoothstep(.23,.62,t))+3.141593;
  float wave=sin(12.*t+seed)*smoothstep(.26,.8,t);
  float radius=97.+4.*sin(seed*5.)+5.*wave-19.*smoothstep(.61,1.,t);
  float fall=smoothstep(.62,1.,t);
  float cap=sqrt(max(.02,1.-pow(max(0.,1.-t*len/109.),2.)));
  float y=101.-t*(len-17.)+fall*(6.*sin(41.*u+seed)+10.*cos(12.*u)-18.);
  p=vec3(sin(th)*(radius+1.3*sin(16.*th+t*5.))*cap,y,-78.+cos(th)*108.*cap+fall*18.);
  earUV.xy=vec2(u,t);
 }
 glow=hover==id?1.:0.;
 fabric=colors[(int(seed)*17+int(seed/7.))%7];
 if(cloth==1){
  int j=gl_VertexID-vcount;
  vec3 ring=profiles[j/64];
  float th=6.2831853*float(j%64)/64.;
  p=vec3(sin(th)*ring.x,ring.y,-76.+cos(th)*ring.z);
  p.y+=smoothstep(90.,215.,ring.x)*7.*abs(sin(th));
  p.y-=10.*cos(th)*smoothstep(-185.,-145.,ring.y);
  p.x*=1.+.065*cos(seed*23.);
  p.z+=sin(th*8.+p.y*.012)*3.-17.*exp(-abs(abs(p.x)-155.+.065*(p.y+260.))*.11)*smoothstep(-170.,-282.,p.y);
 }
 if(cloth==0&&p.y< -109.) {
  float r=length((p.xz+vec2(0.,74.))/vec2(62.,68.));
  p.xz=mix(p.xz,(p.xz+vec2(0.,74.))/max(1.,r)-vec2(0.,74.),smoothstep(-109.,-132.,p.y));
 }
 original=p;
 vec2 dims=focus<0?grid:vec2(1);
 vec2 rc=focus<0?vec2(mod(i,grid.x),floor(i/grid.x)):vec2(0.);
 vec2 ctr=(rc+.5)/dims;
 float phase=seed*9.43;
 float hz=.85+.28*sin(seed*72.83);
 float b=mod(tm+phase,2.8+1.5*cos(seed*63.));
 closed=smoothstep(.015,.063,b)*(1.-smoothstep(.095,.175,b));
 float w=cloth==2?1.:cloth==1?0.:smoothstep(-154.,-86.,p.y);
 float y=focus<0?(.205*sin(hz*tm+phase)+.074*cos(tm*2.+seed)+.38*clamp(aim.x-ctr.x,-.55,.55)):angle;
 float a=focus<0?(.043*cos(hz*tm*1.31+phase)+.12*(ctr.y-aim.y)):dip;
 vec3 d=p-vec3(0,-66,-66);
 vec3 q=vec3(cos(y)*d.x+sin(y)*d.z,d.y,cos(y)*d.z-sin(y)*d.x);
 q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.yz;
 p+=w*(q-d);
 p.y+=1.4*sin(tm*1.9+phase);
 p.x+=4.5*sin(tm*.71+phase)*smoothstep(-390.,-44.,p.y);
 world=p;
 if(mode==0&&focus<0){
  float row=rc.y-(dims.y-1.)*.5;
  float col=rc.x-(dims.x-1.)*.5;
  float d=6000.-row*522.;
  float z=d-p.z-66.;
  float f=min(screen.y*.77*6000./(dims.y*mix(319.,535.,float(grid.x==4.))),screen.x*.96*5200./(dims.x*515.));
  float x=col*513.+(mod(rc.y,2.)-.5)*98.+10.*sin(phase)+sin(tm*.48)*46.;
  float rise=18.*sin(phase*.74);
  vec2 spot=vec2(x+p.x,p.y-row*mix(307.,535.,float(grid.x==4.))+rise+61.);
  cell=vec2(0);
  gl_Position=vec4(spot*2.*f/screen,(z-6000.)*.96,z);
  return;
 }
 vec2 size=screen/dims;
 float scale=min(size.y/360.,size.x/220.)*(focus<0?1.:zoom);
 vec2 local=(p.xy+vec2(0.,23.))*scale*1500./(1500.-p.z-66.);
 cell=local/size;
 vec2 pos=(ctr*2.-1.)*vec2(1,-1)+2.*local/screen;
 if(focus<0)pos.y-=.16*(1.-2.*ctr.y);else pos.y-=.016;gl_Position=vec4(pos,-(p.z+65.)/350.,1.);
}`;
const fs=`#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray skin;
uniform float light;
flat in int cloth;
in vec3 fabric;
in float glow;
uniform int debugMode;
in vec3 original,world;
in vec4 earUV;
in vec2 earMix;
in vec2 cell;
in float closed;
flat in float layer;
out vec4 color;
vec2 project(vec3 p,float a){
 float z=sin(a)*p.x+cos(a)*(p.z+66.);
 float x=cos(a)*p.x-sin(a)*(p.z+66.);
 return clamp(.5+vec2(x*1.25,-p.y-17.)/(2.*.100697*(1550.-z)),.003,.997);
}
vec3 sampleView(vec2 uv){return texture(skin,vec3(uv,layer)).rgb;}
void main(){
 if(max(abs(cell.x),abs(cell.y))>.497)discard;
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 if(cloth==1){
   float ripple=.021*sin(original.x*.22+original.y*.091);
   float k=max(0.,dot(n,normalize(vec3(-.48,.72,.54))));
   float shadow=smoothstep(55.,158.,length(original.xz+vec2(0,65)));
   vec3 c=fabric*(.42+.62*k+ripple)*(.45+.55*shadow);
   c+=.052*exp(-abs(abs(original.x)-161.-.08*original.y)*.47);
   c=mix(vec3(.045,.061,.078),c,smoothstep(-426.,-265.,original.y));
   color=vec4(debugMode==1?n*.5+.5:c+glow*vec3(.07,.15,.14),1.);return;
 }
 if(cloth==2){
   float u=earUV.x,t=earUV.y;
   vec2 uv=vec2(.625+.056*sin((u-.5)*8.),.407+.112*t);
   vec3 hair=sampleView(uv);
   float strand=u*410.+sin(9.*t+u*24.);
   hair*=.87+.11*sin(strand)+.06*sin(4.1*strand)+.08*cos(strand*.21);
   hair*=1.-.48*smoothstep(.28,.48,t)*(1.-smoothstep(.1,.32,abs(u-.5)));
   hair+=.045*pow(max(0.,dot(n,normalize(vec3(-.45,.6,.6)))),4.);
   // 髮根與頭皮共用同一組相機投影，沿髮束逐漸過渡至後腦紋理。
   vec3 q=original;
   vec2 sideUV=vec2(q.x<0.?.5:.75,0.)+project(q,sign(q.x)*1.3962634)*vec2(.25,.3125);
   float theta=degrees(atan(abs(q.x),q.z+66.));
   vec3 roots=mix(sampleView(project(q,0.)*vec2(.5,.625)),sampleView(sideUV),smoothstep(38.,74.,theta));
   roots=mix(roots,sampleView(vec2(.5,.3125)+project(q,3.14159)*vec2(.25,.3125)),smoothstep(119.,145.,theta));
   hair=mix(hair,roots,smoothstep(12.,68.,q.y));
   color=vec4(debugMode==1?n*.5+.5:hair+glow*.045,1.);return;
 }
 vec3 p=original;
 vec2 uv=project(p,0.);
 vec3 c=sampleView(uv*vec2(.5,.625));
 float side=smoothstep(38.,74.,degrees(atan(abs(p.x),p.z+66.)));
 vec2 s=vec2(p.x<0.?.5:.75,0.)+project(p,sign(p.x)*1.3962634)*vec2(.25,.3125);
 vec3 sc=sampleView(s);
 vec3 back=sampleView(vec2(.5,.3125)+project(p,3.14159)*vec2(.25,.3125));
 float bk=smoothstep(119.,145.,degrees(atan(abs(p.x),p.z+66.)));
 if(closed>.001&&p.z>-12.&&abs(p.y)<25.){
  float e=(1.-smoothstep(9.,21.,abs(p.y)))*(1.-smoothstep(16.,27.,abs(abs(p.x)-32.)));
  c=mix(c,sampleView(vec2(0.,.625)+uv*vec2(.25,.3125)),closed*e);
 }
 c=mix(mix(c,sc,side),back,bk);
 if(earMix.x>.002)c=mix(c,mix(sampleView(earUV.xy),sampleView(earUV.zw),smoothstep(.2,.8,earMix.y)),earMix.x);
 float k=smoothstep(-.4,.65,dot(n,normalize(vec3(light,.4,.48))));
 c*=.89+.16*k+.085*glow;
 if(debugMode==1)c=n*.5+.5;
 color=vec4(c,1.);
}`;
class Stage{
 constructor(canvas,indices){
 const g=this.g=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false});
 if(!g)throw Error('需要 WebGL 2');
 const pr=this.program=g.createProgram();
 for(const [type,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
 let sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));g.attachShader(pr,sh)}
 g.transformFeedbackVaryings(pr,['original','earUV','earMix','fabric'],g.INTERLEAVED_ATTRIBS)
 g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));g.useProgram(pr)
 this.u=Object.fromEntries('geo skin tm aim first grid screen debugMode focus angle dip zoom light mode vcount hover bankOffset earCount'.split(' ').map(k=>[k,g.getUniformLocation(pr,k)]))
 this.base=manifest.info.N
 let jacket=[]
 for(let j=0;j<13;j++)for(let i=0;i<64;i++){
  const v=this.base+64*j+i,w=v+(i===63?-63:1)
  jacket.push(v,v+64,w,w,v+64,w+64)
 }
 if(longHair)for(let j=0;j<32;j++)for(let i=0;i<64;i++){
  const v=this.base+896+j*65+i
  jacket.push(v,v+65,v+1,v+1,v+65,v+66)
 }
 const combined=new Uint16Array(indices.length+jacket.length)
 combined.set(indices);combined.set(jacket,indices.length);indices=combined
 this.indices=indices
 this.count=indices.length;g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW)
 g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texStorage2D(g.TEXTURE_2D,1,g.RGBA16I,256,176*20)
 for(let p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.NEAREST)
 g.uniform1i(this.u.geo,0)
 g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D_ARRAY,g.createTexture());g.texStorage3D(g.TEXTURE_2D_ARRAY,1,g.RGBA8,1024,1024,40)
 for(let p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D_ARRAY,p,g.LINEAR)
 g.uniform1i(this.u.skin,1);g.uniform1i(this.u.earCount,manifest.info.earN)
 g.enable(g.DEPTH_TEST);g.clearColor(.045,.061,.078,1)
 Object.assign(this,{offset:0,focus:-1,first:0,mode:0,hover:-1,angle:0,dip:0,zoom:1,aim:[.5,.5],cols:5,debug:0})
 }
 upload(slot,xyz,img){
 let g=this.g,v=new Int16Array(128*176*4),N=this.base
 for(let i=0;i<manifest.info.earN;i++)v[4*i+3]=xyz[3*N+i]
 for(let i=0;i<N;i++){v[4*i]=xyz[3*i];v[4*i+1]=xyz[3*i+1];v[4*i+2]=xyz[3*i+2]}
 g.activeTexture(g.TEXTURE0);g.texSubImage2D(g.TEXTURE_2D,0,128*(slot%2),176*Math.floor(slot/2),128,176,g.RGBA_INTEGER,g.SHORT,v)
 g.activeTexture(g.TEXTURE1);g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,slot,1024,1024,1,g.RGBA,g.UNSIGNED_BYTE,img)
 }
 draw(t){
 const g=this.g,u=this.u,w=g.canvas.width,h=g.canvas.height;
 g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
 g.uniform2f(u.screen,w,h);g.uniform2f(u.grid,this.cols,20/this.cols);g.uniform2f(u.aim,...this.aim)
 g.uniform1i(u.bankOffset,this.offset);g.uniform1i(u.mode,this.mode);g.uniform1i(u.vcount,this.base);g.uniform1i(u.hover,this.hover);g.uniform1i(u.first,this.first);g.uniform1i(u.focus,this.focus);g.uniform1i(u.debugMode,this.debug)
 g.uniform1f(u.tm,t);g.uniform1f(u.angle,this.angle);g.uniform1f(u.dip,this.dip);g.uniform1f(u.zoom,this.zoom);g.uniform1f(u.light,Math.sin(t*.6))
 g.drawElementsInstanced(g.TRIANGLES,this.count,g.UNSIGNED_SHORT,0,this.focus<0?20:1)
 }
}
