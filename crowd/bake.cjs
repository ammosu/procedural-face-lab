const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const {chromium}=require('playwright-core')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const ears=require('./ears.cjs'),mouths=require('./mouths.cjs'),cam=require('./ear-camera.json')
const female=process.argv.includes('--female')
const dir=female?'women/':''
const pop=require('./genes.cjs').map((p,i)=>({...p,ear:ears[i],mouth:mouths[i]}))
if(female) for(const p of pop){
 const q=p.params
 q.beard=0
 q.hair=.85+.15*((p.id*37)%101)/100
 q.hairLen=.85+.6*((p.id*31)%101)/100
 q.red*=.55
 q.pores*=.85
}
// 注入點必須各出現一次；原始碼改動後若對不上就直接中止，不會默默烘焙出沒有變形的臉
const inject=(src,list)=>list.reduce((h,[at,to])=>{const n=h.split(at).length-1;if(n!==1)throw Error('注入點出現 '+n+' 次：'+at);return h.replace(at,()=>to)},src)
const html=inject(read(female?'../female/index.html':'opus/index.html'),[
 ['vec3 headXf(vec3 o,vec3 r){',read('shape.glsl')+'\nvec3 headXf(vec3 o,vec3 r){'],
 ['o=propo(o);','o=identityShape(propo(o));'],
 ['const app=window.__app=new App();','const EARCAM='+JSON.stringify(cam)+';\n'+read('ear-shape.js')+read('baker.js')+'\nconst app=window.__app=new App();']])
module.exports={html,pop}
if(require.main===module)(async()=>{
 fs.mkdirSync(dir+'data',{recursive:true})
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:512,height:640}})
 p.on('pageerror',e=>console.error(e.message.slice(0,340)));p.on('console',e=>{if(['error','warning'].includes(e.type()))console.log(e.text().slice(0,280))})
 await p.route('**/lab.html*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto(pathToFileURL(path.resolve('lab.html')).href+'?manual=1')
 await p.waitForFunction(()=>window.__app?.ready||document.body.innerText.includes('無法啟動'),null,{timeout:90000})
 const {idx,...info}=await p.evaluate(()=>window.baker())
 console.log(info)
 fs.writeFileSync(dir+'data/indices.bin',Buffer.from(idx,'base64'));fs.writeFileSync(dir+'population.json',JSON.stringify({info,pop},null,2))
 const args=process.argv.slice(2).filter(x=>x!=='--female')
 for(let npc of pop.slice(+(args[0]||1)-1,+(args[1]||100))){
  const o=await p.evaluate(v=>window.bake(v),npc)
  if(o.miss)console.warn('耳部超出圖塊',npc.id,o.miss)
  if(o.error)throw Error('WebGL '+o.error)
  for(let [k,ext] of [['geo','.bin'],['portrait','.webp'],['atlas','-atlas.webp']])fs.writeFileSync(dir+'data/'+npc.id+ext,Buffer.from(o[k],'base64'))
  if(npc.id%5===0||npc.id===1)console.log(npc.id,new Date().toISOString())
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

