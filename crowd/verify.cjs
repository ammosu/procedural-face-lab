const {chromium}=require('playwright-core')
const fs=require('fs'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:800}})
let problems=[];p.on('pageerror',e=>problems.push(e.message));p.setDefaultTimeout(8000)
await p.goto(require('url').pathToFileURL(require('path').resolve(process.argv.includes('--female')?'women/CrowdLab.html':'CrowdLab.html')).href)
await p.waitForFunction(()=>window.ready)
let click=sel=>p.locator(sel).click(),shot=name=>p.screenshot({path:require('path').join(process.env.SHOTS||'.',name+'.jpg'),quality:95})
await click('#grid')
await p.mouse.click(380,153)
assert.equal(await p.evaluate(()=>stage.focus),1)
await shot('close')
await p.mouse.move(512,440);await p.mouse.down();await p.mouse.move(623,439,{steps:6});await p.mouse.up()
await shot('side')
const [download]=await Promise.all([p.waitForEvent('download'),click('#download')])
const female=process.argv.includes('--female')
assert.equal(download.suggestedFilename(),'CrowdLab-'+(female?'Female':'Male')+'-002.glb')
const data=fs.readFileSync(await download.path())
assert.equal(data.toString('ascii',0,4),'glTF')
assert.equal(data.readUInt32LE(4),2)
assert.equal(data.readUInt32LE(8),data.length)
const end=20+data.readUInt32LE(12)
const doc=JSON.parse(data.toString('utf8',20,end))
assert.deepEqual(doc.meshes.map(m=>m.name),female?['Head','Shirt','Hair']:['Head','Shirt'])
assert.equal(doc.buffers[0].byteLength,data.length-end-8)
assert.equal(doc.images[0].mimeType,'image/png')
const png=end+8+doc.bufferViews[doc.images[0].bufferView].byteOffset
assert.equal(data.readUInt32BE(png),0x89504e47)
assert.equal(await p.evaluate(()=>stage.g.getError()),0)
await click('#norm');await shot('normals');await click('#back')
await click('#scene')
for(let i=1;i<=5;i++){
 await click('#next')
 await p.waitForFunction(i=>!busy&&stage.first===i%5*20,i)
 await p.waitForTimeout(160)
 await shot('batch'+i%5)
}
await click('#game')
for(let i=0;i<5;i++){
 const [x,y]=await p.evaluate(()=>{for(let j=0;j<innerHeight;j+=5)for(let k=0;k<innerWidth;k+=5)if(pick(k,j)===goal)return [k,j+50]})
 await p.mouse.click(x,y);await p.waitForTimeout(70)
}
assert.equal(await p.evaluate(()=>game),false)
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(450);await shot('phone')
assert.equal(await p.evaluate(()=>stage.g.getError()),0)
await click('#grid');await click('#next')
await p.waitForFunction(()=>!busy&&stage.first===20)
const start=p.url().split('#')[0]
for(let i=0;i<2;i++){
 await click('#swap')
 await p.waitForFunction(()=>window.ready&&stage.first===20&&stage.mode===1)
 assert.equal(p.url().split('#')[0]===start,i===1)
 assert.equal(await p.evaluate(()=>stage.g.getError()),0)
}
console.log('errors',problems);assert(!problems.length)
}finally{await b.close()}})()

