// Standalone GLB 2.0 export. Capture the same rest vertices used by the viewer,
// including procedural clothing and hair, before breathing or head rotation.
async function exportGLB(stage,name){
 const g=stage.g,N=stage.base,count=N+896+(longHair?65*33:0)
 const raw=new Float32Array(count*12),buffer=g.createBuffer()
 try{
  stage.draw(0)
  g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,buffer)
  g.bufferData(g.TRANSFORM_FEEDBACK_BUFFER,raw.byteLength,g.STREAM_READ)
  g.enable(g.RASTERIZER_DISCARD)
  g.beginTransformFeedback(g.POINTS)
  g.drawArrays(g.POINTS,0,count)
  g.endTransformFeedback()
  g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER,0,raw)
  if(g.getError()||!raw.every(Number.isFinite))throw Error('Vertex capture failed')
 }finally{
  g.disable(g.RASTERIZER_DISCARD)
  g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,null)
  g.deleteBuffer(buffer)
 }
 const parts=makeParts(raw,stage.indices,N)
 const texture=await bakeAppearance(stage,parts)
 return encodeGLB(name,parts,new Uint8Array(await texture.arrayBuffer()))
}

function makeParts(raw,indices,N){
 const parts=[]
 const bounds=[0,N,N+896]
 const ends=[manifest.info.triangles*3,manifest.info.triangles*3+13*64*6,indices.length]
 const normals=new Float32Array(raw.length/4)
 for(let kind=0;kind<(longHair?3:2);kind++){
  const start=bounds[kind],triangles=[]
  let direction=0
  for(let j=ends[kind-1]||0;j<ends[kind];j+=3){
   const a=indices[j],b=indices[j+1],c=indices[j+2]
   const i=a*12,k=b*12,l=c*12
   const x=raw[k]-raw[i],y=raw[k+1]-raw[i+1],z=raw[k+2]-raw[i+2]
   const X=raw[l]-raw[i],Y=raw[l+1]-raw[i+1],Z=raw[l+2]-raw[i+2]
   const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X
   if(nx*nx+ny*ny+nz*nz<1e-12)continue
   direction+=nx*raw[i]+nz*(raw[i+2]+76)
   for(const v of [a,b,c]){
    normals[v*3]+=nx;normals[v*3+1]+=ny;normals[v*3+2]+=nz
   }
   triangles.push(a,b,c)
  }
  const sign=direction<0?-1:1
  const pos=[],norm=[],uv=[],idx=[],attrs=[],lookup=new Map()
  // One projection per triangle. Split shared vertices only along UV seams.
  for(let j=0;j<triangles.length;j+=3){
   const ids=triangles.slice(j,j+3)
   if(sign<0)ids.reverse()
   let patch=0
   if(kind===0){
    const avg=k=>(raw[ids[0]*12+k]+raw[ids[1]*12+k]+raw[ids[2]*12+k])/3
    const angle=Math.atan2(avg(0),avg(2)+66)
    if(avg(7)>.5)patch=avg(8)>.5?5:4
    else if(Math.abs(angle)>2.27)patch=3
    else if(Math.abs(angle)>.99)patch=angle<0?1:2
   }else if(kind===1&&ids.some(v=>(v-start)%64===63))patch=1
   for(const v of ids){
    const key=v*8+patch
    if(lookup.has(key)){idx.push(lookup.get(key));continue}
    const i=v*12,x=raw[i],y=raw[i+1],z=raw[i+2],n=v*3
    const len=Math.hypot(normals[n],normals[n+1],normals[n+2])
    const normal=len>1e-8?[normals[n]*sign/len,normals[n+1]*sign/len,normals[n+2]*sign/len]:[0,0,1]
    let u,w
    if(kind===2){u=1040+992*raw[i+3];w=8+496*raw[i+4]}
    else if(kind===1){
     const col=(v-start)%64
     u=1040+992*((patch&&col===0)?64:col)/64
     w=520+496*Math.floor((v-start)/64)/13
    }else if(patch>=4){
     const k=i+3+(patch-4)*2
     u=raw[k]*1024;w=raw[k+1]*1024
    }else{
     const a=[0,-1.3962634,1.3962634,Math.PI][patch],s=Math.sin(a),c=Math.cos(a)
     const scale=(patch?160:320)/(.100697*(1550-s*x-c*(z+66)))
     u=[256,640,896,640][patch]+scale*(c*x-s*(z+66))
     w=[320,160,160,480][patch]-scale*(y+17)
    }
    lookup.set(key,pos.length/3);idx.push(pos.length/3)
    pos.push(x*.001,y*.001,z*.001);norm.push(...normal);uv.push(u/2048,w/1024)
    attrs.push(...raw.subarray(i,i+12),...normal,u/2048,w/1024)
   }
  }
  if(pos.length/3>=65535)throw Error('Too many vertices')
  parts.push({name:['Head','Shirt','Hair'][kind],pos:new Float32Array(pos),norm:new Float32Array(norm),
   uv:new Float32Array(uv),idx:new Uint16Array(idx),attrs:new Float32Array(attrs)})
 }
 return parts
}

// Render the existing material in UV space, then pad island borders for filtering.
function bakeAppearance(stage,parts){
 const g=stage.g,W=2048,H=1024
 const program=g.createProgram(),vao=g.createVertexArray(),vb=g.createBuffer(),ib=g.createBuffer()
 const frame=g.createFramebuffer(),target=g.createRenderbuffer(),pixels=new Uint8ClampedArray(W*H*4)
 const vertex=`#version 300 es
 layout(location=0) in vec3 p;
 layout(location=1) in vec4 ear;
 layout(location=2) in vec2 weights;
 layout(location=3) in vec3 dye;
 layout(location=4) in vec3 normal;
 layout(location=5) in vec2 uv;
 uniform int part;
 uniform float slot;
 flat out int cloth;
 flat out float layer;
 out vec3 original,world,fabric;
 out vec4 earUV;
 out vec2 earMix,cell;
 out float closed,glow;
 void main(){
  original=p;world=normal;earUV=ear;earMix=weights;fabric=dye;
  cloth=part;layer=slot;closed=0.;glow=0.;cell=vec2(0.);
  gl_Position=vec4(2.*uv-1.,0.,1.);
 }`
 try{
  const fragment=fs.replace('cross(dFdx(world),dFdy(world))','world')
  for(const [type,code] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
   const shader=g.createShader(type)
   g.shaderSource(shader,code);g.compileShader(shader);g.attachShader(program,shader);g.deleteShader(shader)
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
  }
  g.linkProgram(program)
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
  g.useProgram(program);g.bindVertexArray(vao)
  g.bindFramebuffer(g.FRAMEBUFFER,frame);g.bindRenderbuffer(g.RENDERBUFFER,target)
  g.renderbufferStorage(g.RENDERBUFFER,g.RGBA8,W,H)
  g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,target)
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Texture target unavailable')
  g.viewport(0,0,W,H);g.disable(g.DEPTH_TEST)
  g.clearBufferfv(g.COLOR,0,new Float32Array(4))
  g.uniform1i(g.getUniformLocation(program,'skin'),1)
  g.uniform1f(g.getUniformLocation(program,'slot'),stage.offset+stage.focus)
  g.bindBuffer(g.ARRAY_BUFFER,vb);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib)
  let offset=0
  for(const [i,size] of [3,4,2,3,3,2].entries()){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,size,g.FLOAT,false,68,offset);offset+=size*4
  }
  for(const [kind,part] of parts.entries()){
   g.bufferData(g.ARRAY_BUFFER,part.attrs,g.STREAM_DRAW)
   g.bufferData(g.ELEMENT_ARRAY_BUFFER,part.idx,g.STREAM_DRAW)
   g.uniform1i(g.getUniformLocation(program,'part'),kind)
   g.drawElements(g.TRIANGLES,part.idx.length,g.UNSIGNED_SHORT,0)
  }
  g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(pixels.buffer))
  if(g.getError())throw Error('Texture readback failed')
 }finally{
  g.bindVertexArray(null);g.bindFramebuffer(g.FRAMEBUFFER,null);g.enable(g.DEPTH_TEST)
  g.useProgram(stage.program);g.viewport(0,0,g.canvas.width,g.canvas.height)
  g.deleteProgram(program);g.deleteVertexArray(vao);g.deleteBuffer(vb);g.deleteBuffer(ib)
  g.deleteFramebuffer(frame);g.deleteRenderbuffer(target)
 }
 const rgba=new Uint32Array(pixels.buffer),copy=new Uint32Array(rgba.length)
 for(let pass=0;pass<6;pass++){
  copy.set(rgba)
  for(let i=W;i<rgba.length-W;i++)if(!copy[i])rgba[i]=copy[i-1]||copy[i+1]||copy[i-W]||copy[i+W]
 }
 const canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 canvas.getContext('2d').putImageData(new ImageData(pixels,W,H),0,0)
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png'))
}

function encodeGLB(name,parts,png){
 const chunks=[],bufferViews=[],accessors=[],meshes=[],nodes=[],materials=[]
 let length=0
 function append(bytes,target){
  const view=bufferViews.push({buffer:0,byteOffset:length,byteLength:bytes.byteLength,target})-1
  const pad=(-bytes.byteLength)&3
  chunks.push(bytes,new Uint8Array(pad));length+=bytes.byteLength+pad
  return view
 }
 function accessor(bytes,size,position=false){
  const index=size===1
  const a={bufferView:append(bytes,index?34963:34962),componentType:index?5123:5126,
   count:bytes.length/size,type:['','SCALAR','VEC2','VEC3'][size]}
  if(position){
   a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity]
   bytes.forEach((x,i)=>{const k=i%3;a.min[k]=Math.min(a.min[k],x);a.max[k]=Math.max(a.max[k],x)})
  }
  return accessors.push(a)-1
 }
 for(const [i,p] of parts.entries()){
  nodes.push({name:p.name,mesh:i})
  materials.push({name:p.name,doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.88}})
  meshes.push({name:p.name,primitives:[{attributes:{POSITION:accessor(p.pos,3,true),NORMAL:accessor(p.norm,3),TEXCOORD_0:accessor(p.uv,2)},
   indices:accessor(p.idx,1),material:i}]})
 }
 const image=append(png)
 const doc={asset:{version:'2.0',generator:'Procedural Face Lab / CrowdLab'},scene:0,scenes:[{name,nodes:nodes.map((_,i)=>i)}],
  nodes,meshes,materials,textures:[{source:0}],images:[{bufferView:image,mimeType:'image/png'}],
  buffers:[{byteLength:length}],bufferViews,accessors}
 const json=new TextEncoder().encode(JSON.stringify(doc)),pad=new Uint8Array((-json.length)&3).fill(32)
 const size=json.length+pad.length
 return new Blob([new Uint32Array([0x46546c67,2,28+size+length,size,0x4e4f534a]),json,pad,
  new Uint32Array([length,0x004e4942]),...chunks],{type:'model/gltf-binary'})
}
