// Walk through the actual scene; deterministic 30 Hz capture, not used for benchmarks.
const {chromium}=require('playwright-core')
const fs=require('fs'),{spawn}=require('child_process'),{once}=require('events')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await b.newPage({viewport:{width:1440,height:900}})
await p.goto(require('url').pathToFileURL(require('path').resolve('CrowdLab.html')).href)
await p.waitForFunction(()=>window.ready)
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','16','-movflags','+faststart','CrowdLab.mp4'],{stdio:['pipe','inherit','inherit']})
const done=once(ff,'exit')
for(let i=0;i<480;i++){
 if(i===120||i===210||i===360||i===420)await p.evaluate(n=>loadPage(n),i===120?1:i===210?2:i===360?3:4)
 const s=await p.evaluate(i=>{
  stage.aim=[.5+.46*Math.cos(i*.046),.5+.45*Math.sin(i*.026)]
  stage.mode=i>=120&&i<210||i>=420?1:0
  stage.focus=i>=210&&i<360?4:-1
  stage.angle=i>=210?1.18*Math.sin((i-210)*Math.PI/75):0
  stage.zoom=1.07;stage.debug=i>=286&&i<320?1:0
  stage.draw(i/30)
  return cv.toDataURL('image/jpeg',.96).split(',')[1]
 },i)
 if(!ff.stdin.write(Buffer.from(s,'base64')))await once(ff.stdin,'drain')
}
ff.stdin.end();if((await done)[0])throw Error('ffmpeg')
}finally{await b.close()}})()

