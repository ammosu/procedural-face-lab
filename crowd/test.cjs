const {chromium}=require('playwright-core')
const fs=require('fs')
;(async()=>{
 const label=process.argv[2]||'trial',n=Number(process.argv[3]||300)
 const args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']
 if(label.includes('free'))args.push('--disable-frame-rate-limit','--disable-gpu-vsync')
 const b=await chromium.launch({channel:'chrome',headless:true,args})
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.on('pageerror',e=>console.error(e.message.slice(0,300)));p.on('console',e=>{if(e.type()==='error'||e.type()==='warning')console.log(e.text().slice(0,220))})
 const start=Date.now()
 await p.goto(require('url').pathToFileURL(require('path').resolve('CrowdLab.html')).href)
 await p.waitForFunction(()=>window.ready,null,{timeout:15000})
 const device=await p.evaluate(()=>{let g=stage.g;return [g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),g.getError(),g.drawingBufferWidth,g.drawingBufferHeight]})
 console.log(device,Date.now()-start)
 await p.screenshot({path:label+'.jpg',quality:94})
 const results=[]
 for(let page=0;page<Number(process.argv[4]||1);page++){
 let m=await p.evaluate(async([page,n,sync])=>{
 if(page)await loadPage(page)
 let g=stage.g,raf=()=>new Promise(r=>requestAnimationFrame(r))
 const flush=()=>g.readPixels(960,540,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4)); for(let i=0;i<130;i++){await raf();if(sync)flush()}
 let rows=[],a=await raf();if(sync)flush();let z=performance.now()
 for(let i=0;i<n;i++){
  let t=await raf();if(sync)g.readPixels(960,540,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));let now=performance.now();rows.push([t-a,now-z]);z=now;a=t
 }
 const stats=arr=>{let total=arr.reduce((a,b)=>a+b),v=arr.slice().sort((a,b)=>a-b),q=p=>+v[Math.ceil(n*p)-1].toFixed(2)
 return {fps:+(1000*n/total).toFixed(2),median:q(.5),p95:q(.95),p99:q(.99),max:q(1),over20:v.filter(x=>x>20).length,over33:v.filter(x=>x>33).length}}
 return {page,ms:stats(rows.map(x=>x[1])),raf:stats(rows.map(x=>x[0])),error:g.getError(),rows}
 },[page,n,label.includes('sync')])
 console.log(page,m.ms,m.raf);results.push(m);fs.writeFileSync(label+'.json',JSON.stringify({device,chrome:b.version(),n,results}))
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})



