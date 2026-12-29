const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname,require('path').resolve('forma')]}))
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
let p=await b.newPage();p.on('pageerror',e=>console.error(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('Gallery.html')).href)
console.log(await p.evaluate(async()=>{
const seen=new Set
for(let i=0;i<30;i++){const ims=[...document.images];await Promise.all(ims.map(m=>m.decode()));for(let m of ims){if(m.naturalWidth!==1200||m.naturalHeight!==1440)throw Error('size');seen.add(m.src)}
next.click()}
swap.click();show.click();return [seen.size,document.querySelector('figcaption').textContent.length,document.body.scrollWidth,innerWidth]
}))
}finally{await b.close()}})()
