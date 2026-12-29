const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await b.newPage({viewport:{width:1920,height:1080}})
await page.goto(require('url').pathToFileURL(require('path').resolve('CrowdLab.html')).href)
await page.waitForFunction(()=>window.ready)
await page.waitForTimeout(1200)
const result=await page.evaluate(async()=>{
 const g=stage.g,raf=()=>new Promise(resolve=>requestAnimationFrame(resolve)),r=[]
 for(let i=0;i<5;i++){
  let a=performance.now(),frames=[a],stop=false
  function beat(){frames.push(performance.now());if(!stop)requestAnimationFrame(beat)}requestAnimationFrame(beat)
  await loadPage((i+1)%5);let t=performance.now();await raf();await raf();stop=true
  let gaps=frames.slice(1).map((x,i)=>x-frames[i])
  r.push({total:+(t-a).toFixed(1),largestGap:+Math.max(...gaps).toFixed(1),over20:gaps.filter(x=>x>20).length})
  await new Promise(r=>setTimeout(r,300))
 }
 return r
})
console.log(result);require('fs').writeFileSync(process.argv[2]+'.json',JSON.stringify(result))
}finally{await b.close()}})()

