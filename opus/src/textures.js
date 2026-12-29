// ============================================================================
// textures.js — 執行時以程式生成的貼圖：3D 雜訊、毛孔細節圖磚、皺紋／斑點圖集
// ============================================================================
const ATLAS_GLSL=/*glsl*/`
vec2 atlasUV(vec3 r){float th=atan(r.x,r.z+75.),a=abs(th),f=a<1.22?.39*a/1.22:.39+.11*(a-1.22)/(3.14159265-1.22);return vec2(.5+sign(th)*f,(r.y+222.)/342.);}
vec2 atlasMM(vec3 r){float a=abs(atan(r.x,r.z+75.)),p=length(r.xz+vec2(0.,75.));return vec2(p*(a<1.22?1.22/.39:17.47),342.);}`;
function atlasUV(x,y,z){const th=Math.atan2(x,z+75),a=Math.abs(th),f=a<1.22?.39*a/1.22:.39+.11*(a-1.22)/(Math.PI-1.22);return[.5+Math.sign(th)*f,(y+222)/342];}
const atlasMM=(x,z)=>{const a=Math.abs(Math.atan2(x,z+75)),p=Math.hypot(x,z+75);return p*(a<1.22?1.22/.39:17.47);};
function makeNoise3(){const N=64,L=16,S=N/L,r=rng(7),lat=new Float32Array(L*L*L*4);for(let i=0;i<lat.length;i++)lat[i]=r();
 const out=new Uint8Array(N*N*N*4),w=[];for(let i=0;i<S;i++){const f=i/S;w.push([(1-f)**3/6,(3*f**3-6*f*f+4)/6,(-3*f**3+3*f*f+3*f+1)/6,f**3/6]);}
 let A=lat,nx=L,ny=L,nz=L;const up=(src,dim)=>{const d=[nx,ny,nz],nd=[...d];nd[dim]*=S;const o=new Float32Array(nd[0]*nd[1]*nd[2]*4);for(let z=0;z<nd[2];z++)for(let y=0;y<nd[1];y++)for(let x=0;x<nd[0];x++){const c=[x,y,z],b=c[dim]/S|0,ww=w[c[dim]%S];for(let k=0;k<4;k++){let s=0;for(let q=-1;q<3;q++){const e=[x,y,z];e[dim]=(b+q+L)%L;s+=ww[q+1]*src[((e[2]*d[1]+e[1])*d[0]+e[0])*4+k];}o[((z*nd[1]+y)*nd[0]+x)*4+k]=s;}}nx=nd[0];ny=nd[1];nz=nd[2];return o;};
 A=up(A,0);A=up(A,1);A=up(A,2);for(let i=0;i<out.length;i++)out[i]=clamp(.5+(A[i]-.5)*2.1,0,1)*255;
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texStorage3D(gl.TEXTURE_3D,7,gl.RGBA8,N,N,N);gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,N,N,N,gl.RGBA,gl.UNSIGNED_BYTE,out);gl.generateMipmap(gl.TEXTURE_3D);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return{t};}
// 皮膚細節圖磚：R 毛孔、G 微地形多邊形、B 橘皮起伏、A 細皺（單位：相對高度）
const TILE_MM=28;
const DETAIL_FS=/*glsl*/`
in vec2 vUv;layout(location=0)out vec4 o;
vec2 h2(vec2 p,float P,float s){p=mod(p,P);vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+s*.137);q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h1(vec2 p,float P,float s){return h2(p,P,s+3.1).x;}
float vn(vec2 p,float P,float s){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i,P,s),h1(i+vec2(1,0),P,s),f.x),mix(h1(i+vec2(0,1),P,s),h1(i+vec2(1,1),P,s),f.x),f.y);}
vec3 wor(vec2 p,float P,float s,float j){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=h2(i+g,P,s);vec2 d=g+.5+(q-.5)*j-f;float l=dot(d,d);if(l<a){b=a;a=l;id=q.x;}else if(l<b)b=l;}return vec3(sqrt(a),sqrt(b),id);}
void main(){vec2 u=vUv;
 vec2 w=vec2(vn(u*14.,14.,1.),vn(u*14.,14.,2.))-.5;vec2 w2=vec2(vn(u*44.,44.,3.),vn(u*44.,44.,4.))-.5;
 // 毛孔：大小不一的凹孔（約 0.9 mm 間距）
 vec3 a=wor(u*31.+w*.6,31.,5.,.95);float sz=.10+.17*a.z*a.z;float pore=exp(-pow(a.x/sz,2.))*(.35+.65*fract(a.z*7.3))+.35*exp(-pow(a.x/(sz*2.3),2.));
 vec3 a2=wor(u*57.+w*1.1,57.,6.,.95);pore+=.42*exp(-pow(a2.x/.17,2.))*step(.35,a2.z);
 // 微地形：兩層不規則多邊形溝紋
 vec2 q=u*vec2(74.,74.)+w*1.5+w2*.45;vec3 b=wor(q,74.,7.,.9);float e1=b.y-b.x;vec3 c=wor(u*143.+w*3.+w2*.9,143.,8.,.9);float e2=c.y-c.x;
 float rel=.62*smoothstep(0.,.42,e1)+.38*smoothstep(0.,.45,e2);rel+=.35*(b.z-.5)*smoothstep(0.,.3,e1);
 // 橘皮
 vec3 d=wor(u*19.+w*.4,19.,9.,.9);float cob=smoothstep(.75,.0,d.x)*.6+.4*vn(u*38.+w*2.,38.,10.);
 // 鵝卵石狀皮丘：略為橫向拉長的飽滿細胞（約 1 mm），內部再分小丘
 vec3 k1=wor(u*vec2(24.,33.)+w*.65+w2*.22,264.,11.,.95),k2=wor(u*vec2(52.,66.)+w*1.4+w2*.45,3432.,12.,.95);
 float p1=1.-exp(-pow((k1.y-k1.x)*2.6,1.5)),p2=1.-exp(-pow((k2.y-k2.x)*2.4,1.5));float crp=p1*(.72+.45*k1.z)*.72+.34*p2*(.4+.6*p1);
 o=vec4(-pore,rel,cob,crp);}`;
function makeDetail(sz){const t=tex16(sz,sz,{mip:true,rep:true,aniso:true}),f=fbo([t]);const p=new Prog('detail',FSQ,DETAIL_FS);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);target(f);p.use({});quad();gl.bindTexture(gl.TEXTURE_2D,t.t);gl.generateMipmap(gl.TEXTURE_2D);gl.deleteFramebuffer(f.f);return t;}
// 圖集：以線段實例繪製皺紋與斑點
const SEG_VS=/*glsl*/`layout(location=0)in vec4 aUV;layout(location=1)in vec4 aP;layout(location=2)in vec4 aC;layout(location=3)in vec4 aQ;out vec2 vM;out vec4 vC;flat out vec3 vL;out vec2 vT;flat out float vR;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 s=vec2(aP.x,342.);vec2 a=aUV.xy*s,b=aUV.zw*s;float L=length(b-a);vec2 d=L>1e-4?(b-a)/L:vec2(1,0),n=vec2(-d.y,d.x);float R=aP.y*3.2;float al=mix(-R,L+R,q.x),ac=mix(-R,R,q.y);vec2 p=a+d*al+n*ac;vM=vec2(al,ac);vL=vec3(L,aP.zw);vC=aC;vR=aP.y;vT=aQ.xy;gl_Position=vec4(p/s*2.-1.,0.,1.);}`;
const SEG_FS=/*glsl*/`in vec2 vM;in vec4 vC;flat in vec3 vL;in vec2 vT;flat in float vR;layout(location=0)out vec4 o;uniform int uKind;
void main(){float x=clamp(vM.x,0.,vL.x);float d=length(vec2(vM.x-x,vM.y))/vR;float t=vL.x>0.?mix(vL.y,vL.z,x/vL.x):.5;float tp=uKind==0?smoothstep(0.,.25,t)*smoothstep(1.,.65,t):1.;float g=uKind==0?exp(-d*1.25)*smoothstep(3.2,2.,d)*(1.-.35*exp(-d*d*9.)):smoothstep(1.3,.18,d+.24*sin(vM.x*1.9/vR+vT.x*40.)*sin(vM.y*1.7/vR+vT.y*31.)+.10*sin(vM.x*1.3/vR-vM.y*1.1/vR+vT.x*17.))*1.12;o=vC*g*tp;}`;
class SegBatch{constructor(){this.d=[];}
 line(pts,r,ch){const N=pts.length-1;for(let i=0;i<N;i++){const a=pts[i],b=pts[i+1],ua=atlasUV(...a),ub=atlasUV(...b);if(Math.abs(ua[0]-ub[0])>.3)continue;this.d.push(...ua,...ub,atlasMM((a[0]+b[0])/2,(a[2]+b[2])/2),r,i/N,(i+1)/N,...ch,0,0,0,0);}}
 dot(p,r,ch,s1=Math.random(),s2=0){const u=atlasUV(...p);this.d.push(...u,...u,atlasMM(p[0],p[2]),r,0,0,...ch,s1,s2,0,0);}
 draw(prog,kind,t,eq){const f=fbo([t]);target(f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);prog.use({uKind:kind});const v=gl.createVertexArray();gl.bindVertexArray(v);const b=vbo(new Float32Array(this.d));for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i,1);}
  gl.enable(gl.BLEND);gl.blendEquation(eq);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.d.length/16);gl.disable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.deleteBuffer(b);gl.deleteVertexArray(v);gl.deleteFramebuffer(f.f);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.generateMipmap(gl.TEXTURE_2D);}
}
