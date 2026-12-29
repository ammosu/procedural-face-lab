const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const req=n=>require(require.resolve(n,{paths:[__dirname,path.resolve('forma')]}))
const {chromium}=req('playwright-core'),read=f=>fs.readFileSync(f,'utf8')
const replace=(s,a,b)=>{if(!s.includes(a))throw Error(a);return s.replace(a,()=>b)}
function forma(){
let s=read('forma/portrait.js')
for(let [a,b] of [
['new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 50)','new T.PerspectiveCamera(12,1,.1,60)'],
['F_fill*vec3(.25,.246,.263)+F_key*vec3(.822,.814,.801)','vec3(.25)+vec3(.82)'],
['float rim=max(0.,dot(N,normalize(vec3(.85,.65,-.43))));','float rim=0.;'],
['col+=.048*base','col+=.0*base'],['col+=.067*base','col+=.0*base']])s=replace(s,a,b)
s=s.trim().slice(0,-'requestAnimationFrame(draw);'.length)+
'window.take=({age,yaw,L,fov,ipd,dx,dy})=>{A=age;blink=0;rebuild();drops.visible=false;uni.lamp.value.set(...L);uni.look.value.set(0,0);uni.elapsed.value=30;S.background=new T.Color(0);C.fov=fov;C.aspect=innerWidth/innerHeight;C.position.z=ipd*22;C.updateProjectionMatrix();H.rotation.set(0,yaw,0);H.position.set(-.009+dx,-.105+.04*uni.young.value+dy,-.938-.013*uni.young.value);let t=H.position.clone();t.y=0;t.applyAxisAngle(new V(0,1,0),yaw);H.position.x=t.x;H.position.z=t.z;render();return canvas.toDataURL()}'
const js=req('esbuild').buildSync({stdin:{contents:s,resolveDir:__dirname},nodePaths:[path.resolve('forma/node_modules')],bundle:true,minify:true,write:false}).outputFiles[0].text
return replace(read('forma/index.html'),'<script src="forma.js"></script>','<script>'+js.replaceAll('</script','<\\/script')+'</script>')
}
function opus(){
let s=read('opus/index.html')
// Preserve native angular size of the key catchlight while moving shadow source far away.
s=replace(s,'box(vW,R,uLP[0],','box(vW,R,normalize(uLP[0])*520.,')
s=replace(s,'float sr=size*nf.z/z*.55;','float sr=min(size,70.)*nf.z/z*.55;')
return s
}
function gray(y){
 let lo=0,hi=10
 for(let i=0;i<48;i++){let m=(lo+hi)/2,x=(Math.log2(.18*m)+12.47393)/16.5,l=15.5*x**6-40.14*x**5+31.96*x**4-6.868*x**3+.4298*x*x+.1191*x-.00232
 if(l+.9*(l**1.8-l)<y)lo=m;else hi=m}
 return hi
}
const grey=.461356,ambient=gray(grey*.25),key=gray(grey*1.07)-ambient
console.log({ambient,key})
function init(){
 const a=window.__app,r=a.R,orig=r.frame.bind(r)
 window.take=({age,yaw,L,fov,ipd,dx,dy,ambient,key})=>{
 let c=Math.cos(yaw),s=Math.sin(yaw),[x,y,z]=L,k=25000/Math.hypot(...L),zero=[0,0,0],rgb=n=>[n,n,n]
 r.frame=(u,...rest)=>{
 u.uLP[0]=[(x*c-z*s)*k,y*k,(z*c+x*s)*k];u.uLR[0]=70*25000/520;u.uLC=[rgb(key),zero,zero,zero]
 u.uAmbU=u.uAmbD=rgb(ambient);u.uAmbF=u.uBg=zero;u.uSmile=u.uRaise=u.uFrown=u.uSquint=u.uExprB=u.uExprA=u.uJaw=0;u.uBlink=u.uGaze=[0,0];u.uHeadQ=[0,0,0,1];u.uHeadT=zero;u.uSoft=1
 return orig(u,...rest)}
 Object.assign(a.S,a.PARAM,{age,yaw:-yaw*180/Math.PI,pitch:0,tx:dx,ty:dy,tz:12,dist:22*ipd,fov,dof:0,vig:0,exposure:1,smile:0,raise:0,squint:0,jaw:0,blinkL:0,blinkR:0,gazeY:0,ss:1})
 a.settle(32);return a.cv.toDataURL()
 }
}
;(async()=>{
let test=process.argv.includes('test'),b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
console.log(b.version())
for(const name of process.argv.slice(2).filter(n=>['forma','opus'].includes(n))){
const html=name==='forma'?forma():opus()
const p=await b.newPage({viewport:{width:1200,height:1440}})
p.on('pageerror',e=>console.error(e.message.slice(0,250)));p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,250))})
await p.route('**/studio.html*',r=>r.fulfill({contentType:'text/html',body:html}))
await p.goto(pathToFileURL(path.resolve('studio.html')).href+'?manual=1')
if(name==='opus'){await p.waitForFunction(()=>window.__app?.ready,null,{timeout:120000});await p.evaluate(init)}
const dir=test?'cal':'frames';fs.mkdirSync(dir,{recursive:true})
const cfg=JSON.parse(read('scale.json').replace(/^\uFEFF/,''))
for(let age of [51,24,74,8,90])for(let deg of (test?[0]:[0,-30,30]))for(let l of (test?[0]:[0,1])){
let [ipd,dx,dy]=cfg[name][age]||cfg[name].base
let opts={age,ipd,dx,dy,yaw:deg*Math.PI/180,L:l?[1,.28,.19]:[-.8,.55,.85],fov:2*Math.atan(4.65/44)*180/Math.PI,ambient,key}
const data=await p.evaluate(o=>window.take(o),opts)
const id=name+'_'+age+'_'+deg+'_'+l
fs.writeFileSync(dir+'/'+id+'.png',Buffer.from(data.split(',')[1],'base64'));console.log(id,data.length)
}
await p.close()
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

