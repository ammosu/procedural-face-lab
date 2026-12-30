const fs=require('fs')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const female=process.argv.includes('--female')
const prefix=female?'women/':''
const data={},manifest=JSON.parse(read(prefix+'population.json'))
if(manifest.pop.length!==100)throw Error('Expected 100 portraits')
const include=f=>{if(!fs.existsSync(prefix+'data/'+f))throw Error('Missing '+f)}
include('indices.bin')
for(const {id} of manifest.pop)for(const ext of ['.bin','.webp','-atlas.webp'])include(id+ext)
for(const f of fs.readdirSync(prefix+'data'))if(/^(indices\.bin|\d+(?:-atlas)?\.(?:bin|webp))$/.test(f))data[f]=fs.readFileSync(prefix+'data/'+f).toString('base64')
const name=female?'女性':'男性'
const links=['男性','女性'].map((n,i)=>n===name?
 '<span aria-current="page">'+n+'</span>':
 '<a id="swap" href="'+(i?'women/':'../')+'CrowdLab.html">'+n+'</a>').join('')
const layout=read('layout.html').replace('<!--versions-->',links).replace('百面 · NPC','百面 · '+name+'版 · NPC')
fs.writeFileSync(prefix+'CrowdLab.html',layout.replace('/*SCRIPT*/',()=>['const bank='+JSON.stringify(data),'const manifest='+read(prefix+'population.json'),'const longHair='+female,'const EARCAM='+read('ear-camera.json'),read('engine.js'),read('export-glb.js'),read('app.js')].join(';\n')))
