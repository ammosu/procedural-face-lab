// ============================================================================
// longhair.js — 側分中長髮：每一根髮絲從頭皮出發，沿「梳理方向 + 重力」的流場逐步生長，
// 途中以頭部／耳朵／頸肩的距離場做碰撞，因此髮絲是披在頭上，而不是一頂套上去的殼。
// 路徑在成人靜止形狀中計算，再套用與頭部相同的 femWarp／kidShape，確保各年齡都貼合。
// ============================================================================
const LONG_VS=/*glsl*/`
layout(location=0)in vec4 aS;layout(location=1)in vec4 aS2;layout(location=2)in vec3 aPA;layout(location=3)in vec3 aPB;layout(location=4)in vec3 aRN;
uniform sampler2D uTA,uTK;uniform mat4 uVP;uniform vec3 uCam;uniform float uMorph,uAge,uPxK,uGray,uLenL,uWMul,uSeg,uShadow,uHairOn,uWetH,uFirst;uniform vec4 uWindH;uniform vec3 uSway;
${DEFORM}
out vec3 vW,vT,vNr;out vec4 vI;flat out vec4 vK;out float vSide;out float vOc;
float hs(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 cp(int id,int k){int q=id*${LH.N}+clamp(k,0,${LH.N-1});ivec2 c=ivec2(q%${LH.W},q/${LH.W});vec3 a=texelFetch(uTA,c,0).xyz;if(uKid>0.)a=mix(a,texelFetch(uTK,c,0).xyz,uKid);return a;}
float occ(int id,float t){float u=clamp(t,0.,1.)*${LH.N-1}.;int k=int(min(floor(u),${LH.N-2}.));int q=id*${LH.N}+k;return mix(texelFetch(uTA,ivec2(q%${LH.W},q/${LH.W}),0).w,texelFetch(uTA,ivec2((q+1)%${LH.W},(q+1)/${LH.W}),0).w,u-float(k));}
vec3 curve(int id,float t){float u=clamp(t,0.,1.)*${LH.N-1}.,f=floor(u);int k=int(min(f,${LH.N-2}.));f=u-float(k);vec3 a=cp(id,k-1),b=cp(id,k),c=cp(id,k+1),d=cp(id,k+2);return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);}
vec3 place(int id,float t,vec3 dr,float s,out vec3 q){vec3 p=curve(id,t);p+=dr*exp(-s/45.);
 vec3 rd=normalize(vec3(p.x,0.,p.z+82.)+1e-4);float fr=smoothstep(12.,150.,s);
 p+=rd*fr*uKid*4.;
 p-=rd*fr*(uWetH*2.2+smoothstep(55.,90.,uAge)*1.5)*step(-135.,p.y);
 // 臉頰被拉扯時，鄰近髮絲跟著讓開
 if(uPullC.w>1.){float pd=distance(p,uPullC.xyz)/(uPullC.w*1.25);p+=uPullD*exp(-pd*pd*1.15)*fr;}
 // 轉頭慣性
 float sw=fr*smoothstep(20.,-110.,p.y);float c=cos(uSway.x*sw),z=sin(uSway.x*sw);vec3 v=p-vec3(0.,0.,-82.);p=vec3(c*v.x+z*v.z,v.y,-z*v.x+c*v.z)+vec3(uSway.z*sw*40.,0.,-82.+uSway.y*sw*40.);
 float wl=uWindH.w;if(wl>.002){vec3 w=uWindH.xyz-rd*min(dot(uWindH.xyz,rd),0.);float f=.75+.25*sin(uTime*17.+dot(p,vec3(.05,.035,.04))+aS.z*2.);p+=(w*(26.+20.*smoothstep(70.,190.,s))+vec3(0.,7.,0.)+rd*6.*sin(uTime*23.+aS2.x*9.+s*.03)+cross(w,vec3(0.,1.,0.))*7.*sin(uTime*13.+aS2.x*14.+s*.045))*wl*f*fr*smoothstep(60.,-60.,p.y)*(.6+.6*aS.z);}
 q=p;
 // 頭與肩之間用比皮膚更寬的權重過渡，轉頭時長髮是整片扭轉而不是在領口折一道
 return headXf(p,vec3(0.,p.y>-80.?max(p.y,-88.):mix(-160.,-88.,clamp((p.y+192.)/112.,0.,1.)),-82.));}
void main(){int id=gl_InstanceID+int(uFirst);float u=pow(float(gl_VertexID>>1)/uSeg,1.45),sd=float(gl_VertexID&1)*2.-1.;
 float vis=uHairOn*step(.001,aS.w)*(uShadow>0.&&aS2.y>.5?0.:1.)*step(hs(aS.z*6.3),1.-.34*smoothstep(55.,90.,uAge));if(vis<.02){gl_Position=vec4(2.,2.,2.,0.);vW=vT=vNr=vec3(0.);vI=vec4(0.);vK=vec4(0.);vSide=0.;vOc=1.;return;}
 float ageL=mix(1.,.86,smoothstep(50.,82.,uAge))*mix(.90,1.,smoothstep(8.,18.,uAge));
 float tm=clamp(min(aS.y*uLenL*ageL,1.-.20*hs(aS.z*5.1)*hs(aS2.x*3.7)-.05*hs(aS.z*8.3)-uKid*.13*hs(aS2.x*17.3+floor(aS.z*4.))),.04,1.),t=u*tm,s=t*aS.x,e=.012;
 vec3 dr=mix(aPA,aPB,uMorph)-cp(id,0),q,q1;vec3 c=place(id,t,dr,s,q),c1=place(id,t+e,dr,s+e*aS.x,q1);if(t+e>1.){c1=c;c=place(id,t-e,dr,s-e*aS.x,q);vec3 h=c1-c;c1+=h;c+=h;}
 vec3 T=normalize(c1-c+1e-5),V=uCam-c;float dist=length(V);V/=dist;vec3 S=normalize(cross(T,V));float px=dist*uPxK;
 vec3 rad=normalize(mix(aRN,vec3(q.x,mix(.12,0.,smoothstep(0.,-60.,q.y)),(q.z+82.)*.9)/70.,smoothstep(0.,60.,s))+1e-4);vec3 nr=rotQ(uHeadQ,rad);nr=normalize(nr-T*dot(nr,T)+1e-4);
 float wd=aS.w*uWMul*mix(.55,1.,aS2.z)*(1.-.72*smoothstep(.72,1.,u))*mix(1.,.86,smoothstep(50.,85.,uAge)),w1=max(wd,px*.95);if(uShadow>0.)w1=max(wd*2.2,.34);
 float g=clamp(uGray+aS2.w*.5*smoothstep(.02,.45,uGray),0.,1.2)*smoothstep(30.,42.,uAge);
 vW=c;vT=T;vNr=nr;vI=vec4(u,wd/w1,vis,5.);vK=vec4(step(hs(aS.z*13.7+.3)+.002,g*g),hs(aS.z*9.1),clamp(.30+.42*aS2.x+.28*aS.z,0.,1.),s);vSide=sd;vOc=occ(id,t);
 gl_Position=uVP*vec4(c+S*sd*w1*.5,1.);}`;
class LongHair{
 static progs(sm){return{prog:new Prog('long',LONG_VS,HAIR_FS,(sm?'#extension GL_OES_sample_variables:require\n#define SMASK\n':'')+'#define LONGH\n'),progD:new Prog('longD',LONG_VS,'void main(){}')};}
 constructor(H){this.H=H;const t=(d)=>{const o=tex(LH.W,H.H,gl.RGBA32F,gl.RGBA,gl.FLOAT,{near:true});gl.bindTexture(gl.TEXTURE_2D,o.t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,LH.W,H.H,gl.RGBA,gl.FLOAT,d);return o;};this.tA=t(H.TA);this.tK=t(H.TK);H.TA=H.TK=null;
  this.st=vbo(H.st);this.nr=vbo(H.nrm);this.p={};for(const a of AGES)this.p[a]=vbo(H.root[a]);this.va={};const sm=!!gl.getExtension('OES_sample_variables');
  const p=LongHair.progs(sm);this.prog=p.prog;this.progD=p.progD;}
 free(){for(const o of[this.tA,this.tK])gl.deleteTexture(o.t);for(const b of[this.st,this.nr,...Object.values(this.p)])gl.deleteBuffer(b);for(const v of Object.values(this.va))gl.deleteVertexArray(v);}
 vao(a,b){const k=a+'_'+b;if(this.va[k])return this.va[k];const v=gl.createVertexArray();gl.bindVertexArray(v);const at=(bf,l,n,st,off)=>{gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,off);gl.vertexAttribDivisor(l,1);};at(this.st,0,4,32,0);at(this.st,1,4,32,16);at(this.p[a],2,3,12,0);at(this.p[b],3,3,12,0);at(this.nr,4,3,12,0);return this.va[k]=v;}
 draw(R,U,shadow){const px=R.pxmm||.2,lod=mix(1,.64,clamp((px-.22)/.16,0,1)),f=clamp(U.uDensity??1,.2,1)*(shadow?.5:lod),seg=shadow?14:U.uPxK<1.1e-4?48:px>.3?20:26,m=Math.floor(this.H.n*f);(shadow?this.progD:this.prog).use({...U,uTA:this.tA,uTK:this.tK,uSeg:seg,uFirst:0,uWMul:shadow?1/Math.sqrt(f):Math.pow(lod,-.85)/Math.sqrt(f/lod)});gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.vao(R.kA,R.kB));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(seg+1)*2,m);}
}
