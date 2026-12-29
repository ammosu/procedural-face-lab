// ============================================================================
// gl.js — 極簡 WebGL2 工具與矩陣運算（無外部函式庫）
// ============================================================================
let gl;
const V3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];},mix:(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]};
const M4={
 id:()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
 mul:(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;},
 persp:(fy,as,n,f)=>{const t=1/Math.tan(fy/2);return[t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];},
 look:(e,c,u)=>{const z=V3.norm(V3.sub(e,c)),x=V3.norm(V3.cross(u,z)),y=V3.cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V3.dot(x,e),-V3.dot(y,e),-V3.dot(z,e),1];},
 pt:(m,p,w=1)=>{const r=[0,1,2,3].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]*w);return r;},
 inv:m=>{const a=m,b=[],o=new Array(16);const s=(i,j,k,l)=>a[i]*a[j]-a[k]*a[l];b[0]=s(0,5,1,4);b[1]=s(0,6,2,4);b[2]=s(0,7,3,4);b[3]=s(1,6,2,5);b[4]=s(1,7,3,5);b[5]=s(2,7,3,6);b[6]=s(8,13,9,12);b[7]=s(8,14,10,12);b[8]=s(8,15,11,12);b[9]=s(9,14,10,13);b[10]=s(9,15,11,13);b[11]=s(10,15,11,14);const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);
  o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o;}};
class Prog{
 constructor(name,vs,fs,fpre=''){this.name=name;const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\n'+(t===gl.FRAGMENT_SHADER?fpre:'')+'precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;\n'+s);gl.compileShader(o);return o;};
  this.v=mk(gl.VERTEX_SHADER,vs);this.f=mk(gl.FRAGMENT_SHADER,fs);const p=this.p=gl.createProgram();gl.attachShader(p,this.v);gl.attachShader(p,this.f);gl.linkProgram(p);this.u=null;}
 done(){if(this.u)return;const p=this.p;if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const err=gl.getShaderInfoLog(this.v)+'\n'+gl.getShaderInfoLog(this.f)+'\n'+gl.getProgramInfoLog(p);throw new Error('shader '+this.name+': '+err);}
  this.u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),nm=a.name.replace('[0]','');this.u[nm]={l:gl.getUniformLocation(p,a.name),t:a.type,s:a.size};}}
 use(U){this.done();gl.useProgram(this.p);this.tu=0;if(U)this.set(U);return this;}
 set(U){for(const k in this.u){if(!(k in U))continue;const a=this.u[k],v=U[k],l=a.l;switch(a.t){
  case gl.FLOAT:a.s>1?gl.uniform1fv(l,v):gl.uniform1f(l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(l,v.flat?.()??v);break;case gl.FLOAT_VEC3:gl.uniform3fv(l,v.flat?.()??v);break;case gl.FLOAT_VEC4:gl.uniform4fv(l,v.flat?.()??v);break;
  case gl.INT:case gl.BOOL:gl.uniform1i(l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(l,false,v.flat?.()??v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(l,false,v);break;
  case gl.SAMPLER_2D:case gl.SAMPLER_3D:case gl.SAMPLER_2D_SHADOW:case gl.SAMPLER_CUBE:{const u=this.tu++;gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(a.t===gl.SAMPLER_3D?gl.TEXTURE_3D:gl.TEXTURE_2D,v.t||v);gl.uniform1i(l,u);break;}
  default:console.warn('uniform type?',k,a.t);}}return this;}
}
function tex(w,h,ifmt,fmt,type,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);const lv=o.mip?Math.floor(Math.log2(Math.max(w,h)))+1:1;gl.texStorage2D(gl.TEXTURE_2D,lv,ifmt,w,h);
 const f=o.near?gl.NEAREST:gl.LINEAR;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:f);const wr=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);
 if(o.aniso){const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,8);}
 if(o.cmp){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);}
 return{t,w,h};}
const tex16=(w,h,o)=>tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,o);
const texDepth=(w,h)=>tex(w,h,gl.DEPTH_COMPONENT32F,gl.DEPTH_COMPONENT,gl.FLOAT,{near:true});
function fbo(cols,depth){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);cols.forEach((c,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,c.t,0));if(depth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth.t,0);gl.drawBuffers(cols.length?cols.map((_,i)=>gl.COLOR_ATTACHMENT0+i):[gl.NONE]);const s=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(s!==gl.FRAMEBUFFER_COMPLETE)console.error('fbo',s);const r=cols[0]||depth;return{f,w:r.w,h:r.h,cols,depth};}
function fboMS(w,h,n,samples,shareDepth){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const rb=[];const mk=(fmt,at)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,fmt,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,r);rb.push(r);};
 for(let i=0;i<n;i++)mk(gl.RGBA16F,gl.COLOR_ATTACHMENT0+i);if(shareDepth)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,shareDepth);else mk(gl.DEPTH_COMPONENT32F,gl.DEPTH_ATTACHMENT);gl.drawBuffers([...Array(n)].map((_,i)=>gl.COLOR_ATTACHMENT0+i));const s=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(s!==gl.FRAMEBUFFER_COMPLETE)console.error('fboMS',s);return{f,w,h,n,rb};}
function resolveMS(ms,dst,depth=true){ // 逐附件解析
 for(let i=0;i<ms.n;i++){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms.f);gl.readBuffer(gl.COLOR_ATTACHMENT0+i);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,dst.f);gl.drawBuffers([...Array(ms.n)].map((_,k)=>k===i?gl.COLOR_ATTACHMENT0+k:gl.NONE));gl.blitFramebuffer(0,0,ms.w,ms.h,0,0,ms.w,ms.h,gl.COLOR_BUFFER_BIT|(i===0&&depth?gl.DEPTH_BUFFER_BIT:0),gl.NEAREST);}
 gl.drawBuffers([...Array(ms.n)].map((_,k)=>gl.COLOR_ATTACHMENT0+k));}
function freeFbo(o){if(!o)return;gl.deleteFramebuffer(o.f);(o.rb||[]).forEach(r=>gl.deleteRenderbuffer(r));(o.cols||[]).forEach(c=>gl.deleteTexture(c.t));if(o.depth)gl.deleteTexture(o.depth.t);}
function target(f,w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,f?f.f:null);gl.viewport(0,0,f?f.w:w,f?f.h:h);}
const vbo=(d,use)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,use||gl.STATIC_DRAW);return b;};
const FSQ='out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
let _qv;function quad(){_qv=_qv||gl.createVertexArray();gl.bindVertexArray(_qv);gl.drawArrays(gl.TRIANGLES,0,3);}
