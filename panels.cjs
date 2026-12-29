const fs=require('fs'),{randomInt}=require('crypto'),{chromium}=require(require.resolve('playwright-core',{paths:[__dirname,require('path').resolve('forma')]}))
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await b.newPage()
if(!fs.existsSync('key.json'))fs.writeFileSync('key.json',JSON.stringify(randomInt(2)?['forma','opus']:['opus','forma']))
const order=JSON.parse(fs.readFileSync('key.json')),data={},ids={},names={forma:'Forma II · Codex',opus:'無名氏 · Claude'}
for(let [i,n] of order.entries()){
let a='AB'[i];ids[a]=names[n]
for(let f of fs.readdirSync('frames').filter(f=>f.startsWith(n+'_')&&f.endsWith('.png'))){
const k=f.slice(n.length,-4)
data[a+k]=await p.evaluate(async s=>{let m=new Image;m.src=s;await m.decode();let c=document.createElement('canvas');c.width=1200;c.height=1440;c.getContext('2d').drawImage(m,0,0);return c.toDataURL('image/webp',.96)},'data:image/png;base64,'+fs.readFileSync('frames/'+f).toString('base64'))
}}
if(Object.keys(data).length!==60)throw Error('missing images')
fs.writeFileSync('Gallery.html',fs.readFileSync('gallery.template','utf8').replace('IDENTITY',()=>JSON.stringify(ids)).replace('DATASET',()=>JSON.stringify(data)))
await p.evaluate(d=>window.d=d,data)
async function panel(name,keys,w,h,cols,crop){
await p.setViewportSize({width:w*cols,height:h*Math.ceil(keys.length/cols)})
await p.evaluate(async ({keys,w,h,cols,crop})=>{
document.body.style='display:grid;margin:0;grid-template-columns:repeat('+cols+',1fr);background:black;color:white;font:14px system-ui'
document.body.innerHTML=''
for(const k of keys){let div=document.createElement('div');div.style='position:relative;width:'+w+'px;height:'+h+'px;overflow:hidden';let im=new Image;im.src=window.d[k];await im.decode();let scale=w/(crop?.[2]||1200);im.style='position:absolute;width:'+1200*scale+'px;left:'+(-scale*(crop?.[0]||0))+'px;top:'+(-scale*(crop?.[1]||0))+'px';div.append(im);let tag=document.createElement('span');tag.style='position:absolute;top:4px;left:5px;background:#222b;padding:2px 6px';tag.textContent=k.replaceAll('_','  ');div.append(tag);document.body.append(div)}
},{keys,w,h,cols,crop})
await p.screenshot({path:name+'.jpg',quality:96})}
const pair=k=>['A_'+k,'B_'+k]
for(let a of [8,24,51,74,90])await panel('grid'+a,[0,1].flatMap(l=>[0,-30,30].flatMap(t=>pair([a,t,l].join('_')))),240,288,6)
await panel('eyes',[8,24,51,74,90].flatMap(a=>pair(a+'_0_0')),600,196,2,[300,594,600])
await panel('lips',[8,24,51,74,90].flatMap(a=>pair(a+'_0_0')),550,326,2,[325,819,550])
await panel('Pair',pair('51_0_0'),1200,1440,2)
await panel('views',['24_-30_0','51_30_1','74_0_0'].flatMap(pair),520,624,2)
}finally{await b.close()}})()

