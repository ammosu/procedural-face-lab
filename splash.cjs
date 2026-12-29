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
s=s.replace('  requestAnimationFrame(draw);','').replace('-0.2 * flinch,','-.938-0.2 * flinch,')
s+=';window.film=(i)=>{if(i===0){dirty=false;tx=-.013;ty=-.302;pitch=yaw=0;sun.position.copy(uni.lamp.value).normalize().multiplyScalar(5);drops.position.set(tx,ty+.206,-.938)}if(i===90){pour();splash=i/60}draw(i*1000/60);return [canvas.toDataURL("image/png"),uni.wet.value,blink,H.rotation.y]}'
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
 u.uAmbU=u.uAmbD=rgb(ambient);u.uAmbF=u.uBg=zero;u.uSoft=1
 return orig(u,...rest)}
 Object.assign(a.S,a.PARAM,{age,yaw:-yaw*180/Math.PI,pitch:0,tx:dx,ty:dy,tz:12,dist:22*ipd,fov,dof:0,vig:0,exposure:1,smile:0,raise:0,squint:0,jaw:0,blinkL:0,blinkR:0,gazeY:0,ss:1})
 a.S.frown=0; a.settle(32);return a.cv.toDataURL()
 }
}
;(async()=>{
let test=process.argv.includes('test'),b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
console.log(b.version())
for(const name of process.argv.slice(2).filter(n=>['forma','opus'].includes(n))){
const html=name==='forma'?forma():opus()
const p=await b.newPage({viewport:{width:960,height:1152}})
p.on('pageerror',e=>console.error(e.message.slice(0,250)));p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,250))})
await p.route('**/studio.html*',r=>r.fulfill({contentType:'text/html',body:html}))
await p.goto(pathToFileURL(path.resolve('studio.html')).href+'?manual=1')
if(name==='opus'){await p.waitForFunction(()=>window.__app?.ready,null,{timeout:120000});await p.evaluate(init)}
const dir='splash-'+name;fs.mkdirSync(dir,{recursive:true})
const cfg=JSON.parse(read('scale.json').replace(/^\uFEFF/,''))
let [ipd,dx,dy]=cfg[name].base
await p.evaluate(o=>{window.take(o)}, {age:51,ipd,dx,dy,yaw:0,L:[-.8,.55,.85],fov:2*Math.atan(4.65/44)*180/Math.PI,ambient,key})
if(name==='opus')await p.evaluate(()=>{
const a=__app,g=a.sim.glass
window.film=i=>{
 if(i===34){a.ui.setTool('water');g.h=[469,570]}
 if(i===68){const hit=a.pick(469,570);if(!hit)throw Error('no face');const pos=a.headPoint(hit.r);g.throwAt(m=>a.sim.splash(pos,m))}
 if(i===154)a.ui.setTool('hand')
 a.sim.step(1/60,a.S,a.X);a.frame()
 return [a.cv.toDataURL('image/png'),a.X.wet,a.X.blink[0],a.X.add.headYaw,a.sim.P.length,g.t]
}
})
const log=[]
for(let i=0;i<462;i++){
 const [url,...v]=await p.evaluate(i=>window.film(i),i)
 fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.png',Buffer.from(url.split(',')[1],'base64'))
 log.push([i,...v]);if(i%30===0||i>=86&&i<=96){fs.writeFileSync(dir+'/stats.json',JSON.stringify(log));console.log(name,i,v[0],v[1])}
}
fs.writeFileSync(dir+'/stats.json',JSON.stringify(log));await p.close()
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
