const cv=document.querySelector('canvas'),bin=k=>(Uint8Array.fromBase64?Uint8Array.fromBase64(bank[k]):Uint8Array.from(atob(bank[k]),s=>s.charCodeAt(0))).buffer
const stage=window.stage=new Stage(cv,new Uint16Array(bin('indices.bin')))
const resize=()=>{cv.width=innerWidth;cv.height=innerHeight}
resize();window.addEventListener('resize',resize)
async function loadPage(page){
 const ppl=manifest.pop.slice(page*20,page*20+20)
 const offset=stage.offset===0?20:0
 // Preload the next group into unused layers and swap only once all meshes and textures are valid.
 const stride=window.ready?2:10
 for(let j=0;j<20;j+=stride){
  const group=await Promise.all(ppl.slice(j,j+stride).map(async p=>{
   const atlas=new Blob([bin(p.id+'-atlas.webp')],{type:'image/webp'})
   const img=await createImageBitmap(atlas,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
   return [new Int16Array(bin(p.id+'.bin')),img]}))
  if(window.ready)await new Promise(r=>requestAnimationFrame(r))
  group.forEach(([geo,img],k)=>{stage.upload(offset+j+k,geo,img);img.close()})
 }
 stage.offset=offset;stage.first=page*20
}
window.loadPage=loadPage

const $=s=>document.querySelector(s),id=k=>$('#'+k)
let busy=true,game=false,goal=-1,score=0,miss=0,clock=0,drag=null,measuring=null,fx=0,fy=0,timer
function notice(s,ms=1600){clearTimeout(timer);id('status').textContent=s;id('status').hidden=false;if(ms)timer=setTimeout(()=>id('status').hidden=true,ms)}
function target(){
 let old=goal
 do{goal=Math.floor(Math.random()*20)}while(goal===old)
 $('#target img').src='data:image/webp;base64,'+bank[(stage.first+goal+1)+'.webp']
 $('#target span').textContent='命中 '+score+' / 5'
}
function ui(){
 const f=stage.focus
 const swap=id("swap")
 swap.hash="group="+(stage.first/20+1)+"&grid="+Number(stage.mode===1)
 id('how').textContent=f<0?'20 人同場':'單人檢視'
 id('prev').setAttribute('aria-label',f<0?'上一組':'上一人')
 id('next').setAttribute('aria-label',f<0?'下一組':'下一人')
 id('back').hidden=f<0
 id('download').hidden=f<0
 id('target').hidden=!game
 id('norm').hidden=game;id('bench').hidden=f>=0||game
 id('norm').classList.toggle('active',!!stage.debug)
 for(let k of ['game','scene','grid'])id(k).classList.toggle('active',k===(game?'game':stage.mode?'grid':'scene'))
 const rec=manifest.pop[stage.first+Math.max(0,f)]
 id('page').textContent=f<0?(stage.first+1)+' – '+(stage.first+20)+' / 100':'#'+String(rec.id).padStart(3,'0')+'　'+rec.params.age+' 歲'
 id('info').textContent=f>=0?'拖曳旋轉　滾輪縮放　Esc 返回':game?'在 20 人中點選左上角的人物':'移動游標吸引視線　點選角色查看模型及下載 GLB'
 id('hint').hidden=true
}
function switchMode(k){
 if(busy||measuring)return
 game=k===2;stage.mode=k===1?1:0;stage.focus=stage.hover=-1;stage.debug=0
 if(game){score=miss=0;target();notice('找出左上角的人物，答對 5 次過關')}
 ui()
}
id('scene').onclick=()=>switchMode(0);id('grid').onclick=()=>switchMode(1);id('game').onclick=()=>switchMode(2)
id('download').onclick=async()=>{
 if(busy||stage.focus<0)return
 const button=id('download')
 const name='CrowdLab-'+(longHair?'Female':'Male')+'-'+String(stage.first+stage.focus+1).padStart(3,'0')
 busy=button.disabled=true
 notice('正在匯出 '+name+'…',0)
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const blob=await exportGLB(stage,name)
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download=name+'.glb'
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  notice('已產生 '+link.download)
 }catch(e){console.error(e);notice('匯出失敗，請重新整理後再試',4000)}
 finally{busy=button.disabled=false}
}
id('back').onclick=()=>switchMode(stage.mode)
id('norm').onclick=()=>{if(!measuring){stage.debug^=1;ui()}}
async function step(d){
 if(busy||measuring)return
 const focus=stage.focus>=0
 let v=(stage.first+(focus?stage.focus+d:d*20)+100)%100
 let pg=Math.floor(v/20)
 if(pg*20!==stage.first){
  busy=true;notice('切換角色…',0)
  try{await loadPage(pg);id('status').hidden=true}finally{busy=false}
 }
 stage.focus=focus?v%20:-1;stage.hover=-1
 if(game)target();ui()
}
id('prev').onclick=()=>step(-1);id('next').onclick=()=>step(1)
window.addEventListener('keydown',e=>{
 if($('dialog').open)return
 if(e.key==='Escape')switchMode(stage.mode)
 if(e.key==='ArrowLeft')step(-1)
 if(e.key==='ArrowRight')step(1)
})
function pick(x,y){
 const W=cv.width,H=cv.height,C=stage.cols,R=20/C
 let best=-1,small=1e8
 for(let i=0;i<20;i++){
  let row=Math.floor(i/C),col=i%C,phase=(stage.first+i+1)*9.43
  let a=(col+.5)*W/C,b=((row+.5)/R*.84+.08)*H,r=Math.min(H/R*.47,W/C*.47)
  if(!stage.mode){
   row-=(R-1)/2;col-=(C-1)/2
   let scale=Math.min(H*.77*6000/(R*(C===4?535:319)),W*.96*5200/(C*515))/(6000-row*522)
   a=W/2+scale*(col*513+(Math.floor(i/C)%2-.5)*98+10*Math.sin(phase)+Math.sin(clock*.48)*46)
   b=H/2-scale*(-row*(C===4?535:307)+18*Math.sin(phase*.74)+61);r=scale*151
  }
  let dist=Math.hypot((x-a)*1.18,y-b)
  if(dist<r&&dist<small){small=dist;best=i}
 }
 return best
}
function move(e){
 stage.aim=[e.clientX/innerWidth,e.clientY/innerHeight]
 if(stage.focus>=0){
  if(drag){stage.angle=drag.angle+(e.clientX-drag.x)*.01;stage.dip=Math.max(-.35,Math.min(.35,drag.dip+(e.clientY-drag.y)*.006))}
  return
 }
 let n=stage.hover=pick(e.clientX,e.clientY)
 const h=id('hint');h.hidden=n<0||game
 if(!h.hidden){h.textContent='#'+String(stage.first+n+1).padStart(3,'0');h.style.left=e.clientX+'px';h.style.top=e.clientY-10+'px'}
}
cv.onpointermove=move;cv.onpointerleave=()=>{id('hint').hidden=true;stage.hover=-1}
cv.onpointerdown=e=>{
 if(busy||measuring)return
 if(stage.focus>=0){drag={angle:stage.angle,dip:stage.dip,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);return}
 const n=pick(e.clientX,e.clientY)
 if(n<0)return
 if(game){
  if(n!==goal){miss++;notice('再試一次',700);return}
  if(++score===5){switchMode(0);notice('完成 5 次辨認，猜錯 '+miss+' 次',4000);return}
  target();notice('找到了！換下一位',600);return
 }
 stage.focus=n;stage.angle=stage.dip=0;stage.zoom=1;stage.hover=-1;ui()
}
cv.onpointerup=cv.onpointercancel=()=>drag=null
cv.onwheel=e=>{if(stage.focus>=0)stage.zoom=Math.min(3,Math.max(.8,stage.zoom*Math.exp(-e.deltaY*.001)))}
id('bench').onclick=()=>{
 if(!busy&&!measuring){measuring=[];notice('測速中，請保持前景 30 秒',0)}
}
let last=0,frames=0
function tick(t){
 clock=t*.001;stage.cols=innerWidth/innerHeight<1?4:5
 stage.draw(clock)
 if(measuring){
  const m=measuring;m.push(performance.now())
  if(m[m.length-1]-m[0]>=30000){
    let dt=m.slice(1).map((x,i)=>x-m[i]).sort((a,b)=>a-b),fps=dt.length*1000/(m[m.length-1]-m[0])
    $('dialog p').textContent='20 人同場　'+cv.width+' × '+cv.height+'\n平均 '+fps.toFixed(2)+' FPS\nP95 '+dt[Math.ceil(dt.length*.95)-1].toFixed(2)+' ms\nP99 '+dt[Math.ceil(dt.length*.99)-1].toFixed(2)+' ms\n超過 20 ms 的畫面有 '+dt.filter(t=>t>20).length+' 格\n以瀏覽器動畫回呼間隔計算，含排程延遲。'
    measuring=null;id('status').hidden=true;$('dialog').showModal()
  }
 }
 if(!last)last=t
 else if(++frames&&t-last>=750){
  id('rate').innerHTML=(frames*1000/(t-last)).toFixed(1)+' <small>FPS</small>'
  id('size').textContent=cv.width+' × '+cv.height
  frames=0;last=t
 }
 requestAnimationFrame(tick)
}
const viewParams=new URLSearchParams(location.hash.slice(1))
const group=Number(viewParams.get("group"))
stage.mode=viewParams.get("grid")==="1"?1:0
loadPage(Number.isInteger(group)&&group>=1&&group<=5?group-1:0).then(()=>{window.ready=true;busy=false;id('status').hidden=true;ui();requestAnimationFrame(tick)}).catch(e=>notice(e.message,0))
