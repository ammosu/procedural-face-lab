const fs=require('fs')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
let data={}
for(const f of fs.readdirSync('data'))data[f]=fs.readFileSync('data/'+f).toString('base64')
fs.writeFileSync('CrowdLab.html',read('layout.html').replace('/*SCRIPT*/',()=>['const bank='+JSON.stringify(data),'const manifest='+read('population.json'),'const EARCAM='+read('ear-camera.json'),read('engine.js'),read('app.js')].join(';\n')))

