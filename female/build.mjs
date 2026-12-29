// 建置：將 src/ 內所有原始碼合併為單一 index.html（可直接以 file:// 開啟）
import fs from 'node:fs';
const R=f=>fs.readFileSync(new URL('./src/'+f,import.meta.url),'utf8');
const worker=['shared.js','sdf.js','mesh.js','hairgrow.js','worker.js'].map(R).join('\n');
const main=['shared.js','sdf.js','mesh.js','hairgrow.js','gl.js','textures.js','shaders.js','features.js','hair.js','longhair.js','cloth.js','mouth.js','render.js','sim.js','glass.js','audio.js','ui.js','main.js'].filter(f=>fs.existsSync(new URL('./src/'+f,import.meta.url))).map(f=>`\n// ===== ${f} =====\n`+R(f)).join('\n');
new Function(worker);try{new Function(main);}catch(e){fs.writeFileSync('dev/_main.js',main);throw e;}
const esc=s=>s.replace(/<\/script/g,'<\\/script');
const html=R('index.template.html').replace('/*CSS*/',()=>R('style.css')).replace('/*WORKER*/',()=>esc(worker)).replace('/*MAIN*/',()=>esc(main));
fs.writeFileSync(new URL('./index.html',import.meta.url),html);console.log('index.html',(html.length/1024).toFixed(0)+'KB',html.split('\n').length+' 行');
