import subprocess as sp
from pathlib import Path
out=Path('videos')
def run(*args):
 sp.run(['ffmpeg','-v','error','-y',*args],check=True)
common=['-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart']
def label(t,x,c,sz=25):
 return f"drawtext=fontfile='C\\:/Windows/Fonts/seguisb.ttf':text='{t}':x={x}:y=(72-text_h)/2:fontsize={sz}:fontcolor={c}"
for n,title,k,col in [('opus','A    /    CLAUDE OPUS 5.6',3,'0x9ce2cd'),('forma','B    /    CODEX    +    FORMA II',0,'0xffc499')]:
 g="[0:v]split=2[a][b];[a]trim=end_frame=450,setpts=PTS-STARTPTS,fps=30,pad=iw:ih+72:0:72:0x11161a,"+label('1x    /    REAL TIME',736,'0xd2d7df',21)+"[m];[b]trim=start_frame=48:end_frame=228,setpts=2*(PTS-STARTPTS),fps=30,pad=iw:ih+72:0:72:0x11161a,"+label('0.5x    /    REPLAY',736,'0xffffff',21)+"[r];[m][r]concat=n=2:v=1:a=0,"+label(title,30,col)+",drawbox=x=0:y=70:w=iw:h=2:color="+col+":t=fill[v]"
 run('-framerate','60','-start_number',str(k),'-i','splash-'+n+'/%04d.png','-filter_complex',g,'-map','[v]',*common,out/(n+'.mp4'))
run('-i',out/'opus.mp4','-i',out/'forma.mp4','-filter_complex','hstack,drawbox=x=959:y=0:w=2:h=ih:color=0x282e33:t=fill',*common,out/'side-by-side.mp4')
run('-ss','1.6','-i',out/'side-by-side.mp4','-frames:v','1','-vf','scale=1200:-2','-q:v','2',out/'preview.jpg')
