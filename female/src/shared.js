// ============================================================================
// shared.js — 主執行緒與 worker 共用：數學工具、解剖定位點、眼／唇曲線
// 單位：公釐 (mm)。+x = 觀者右側，+y = 上，+z = 朝向觀者。原點在兩眼球中心連線中點。
// ============================================================================
const clamp=(x,a,b)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const EYE={x:32,y:0,z:0,r:12.4,xi:-15.4,xo:12.9};          // 眼球中心、半徑、內外眥（局部 x，朝外為正）
// 眼裂曲線：t=0 內眥、t=1 外眥
function lidT(lx){return clamp((lx-EYE.xi)/(EYE.xo-EYE.xi),0,1);}
function canthY(t){return mix(-1.7,1.75,t);}
function lidUp(lx){const t=lidT(lx);return canthY(t)+5.6*Math.pow(Math.max(Math.sin(Math.PI*Math.pow(t,.88)),0),.72)*(1-.6*Math.exp(-t*15));}
function lidLo(lx){const t=lidT(lx);return canthY(t)-5.0*Math.pow(Math.max(Math.sin(Math.PI*Math.pow(t,1.18)),0),.85)*(1-.45*Math.exp(-t*15));}
const MOUTH={w:29.5,y:-68.8};
// 唇線、上唇緣、下唇緣（x 為絕對值）
function lipLine(x){const t=x/MOUTH.w;return MOUTH.y-.6*Math.exp(-x*x/30)+.6*(Math.exp(-(x-9)*(x-9)/60)+Math.exp(-(x+9)*(x+9)/60))-1.35*t*t*t;}
function lipTop(x){const t=clamp(x/MOUTH.w,0,1);return lipLine(x)+7.4*Math.pow(1-Math.pow(t,1.9),.8)-1.7*Math.exp(-x*x/13);}
function lipBot(x){const t=clamp(x/MOUTH.w,0,1);return lipLine(x)-9.6*Math.pow(1-Math.pow(t,2.1),.85)+.75*Math.exp(-x*x/38);}
// 可重現亂數
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
// Catmull-Rom 取樣
function crv(pts,n){const out=[],N=pts.length-1;for(let i=0;i<=n;i++){const u=i/n*N,k=Math.min(N-1,u|0),f=u-k;const a=pts[Math.max(0,k-1)],b=pts[k],c=pts[k+1],d=pts[Math.min(N,k+2)];out.push(b.map((_,j)=>.5*((2*b[j])+(-a[j]+c[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(-a[j]+3*b[j]-3*c[j]+d[j])*f*f*f)));}return out;}
const AGES=[8,24,58,90];

const V3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];},mix:(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]};
