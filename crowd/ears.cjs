// 耳朵遺傳參數：獨立種子，不會動到 genes.cjs 的亂數序列、16 個 dna 與 params。
// 每個參數在 100 人之間分層抽樣，再替左右耳各加少量偏差。
let seed=90417
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const lerp=(a,b,t)=>a+(b-a)*t
// 名稱：[最小, 最大, 左右偏差, 分布指數(>1 偏向最小值)]
const RANGE={
 height:[.84,1.17,.012],      // 耳長倍率
 width:[.84,1.19,.015],       // 耳寬倍率
 protrude:[-10,25,2,1.25],    // 外翻角（度），負值貼近頭側
 tilt:[-9,14,1.2],            // 後仰角（度）
 flare:[-7,9,1],              // 上半部外傾（度）
 rise:[-3,3,.6],              // 位置高低 mm
 topWidth:[-.2,.2,.02],       // 上半部寬窄
 corner:[-2.6,4.2,.35],       // 後上角：圓削到方正 mm
 apex:[-1.6,3.8,.3,1.5],      // 耳尖 mm
 back:[-2.4,2.4,.3],          // 後緣平直或鼓起 mm
 lobeAttach:[0,1,.05],        // 0 游離、1 貼連
 lobeLength:[-1.8,7.5,.5,1.2],  // 耳垂長 mm
 lobeWidth:[-.16,.26,.02],
 lobeThick:[-.25,.6,.05],
 lobeCurl:[-2.5,3,.4],        // 耳垂向內收或向外翹 mm
 antihelix:[.15,1.65,.06],    // 對耳輪隆起倍率
 antiShift:[-2.4,2.6,.2],     // 對耳輪前後位置 mm
 crusUp:[.1,1.9,.08],crusLow:[.1,1.9,.08], // 對耳輪上下腳
 scapha:[.1,2.1,.08],         // 舟狀窩深度
 fossa:[.2,2.6,.1],           // 三角窩深度
 concha:[.72,1.3,.03],        // 耳甲深度
 antitragus:[.1,2.1,.08],
 tragus:[-1.4,2.6,.15],       // 耳屏突出 mm
 helixThick:[.68,1.5,.04],    // 耳輪粗細
 helixLift:[-1.6,1.8,.15],    // 耳輪邊緣朝外或內捲 mm
 cup:[-2,3.6,.3]              // 上緣杯狀前傾 mm
}
const ears=Array.from({length:100},()=>({}))
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
for(const [k,[a,b,,pow=1]] of Object.entries(RANGE)){
 const order=shuffle(ears.slice())
 order.forEach((e,i)=>{let t=(i+random())/100
  if(k==='lobeAttach')t=t<.5?.5*Math.pow(2*t,1.7):1-.5*Math.pow(2-2*t,1.7) // 偏向兩端，仍保留中間型
  e[k]=lerp(a,b,Math.pow(t,pow))})
}
// 達爾文結節：約三成的人有
shuffle(ears.slice()).forEach((e,i)=>{e.darwin=i<30?.45+.55*random():0})
module.exports=ears.map(e=>{
 // 長寬保留各自變化，但避免極端瘦長或扁寬
 e.width=lerp(e.width,e.height,.22)
 const side=()=>Object.fromEntries(Object.entries(e).map(([k,v])=>{
  const s=k==='darwin'?(v?.12:0):RANGE[k][2],j=(random()+random()-1)*s
  return [k,+(k==='lobeAttach'||k==='darwin'?Math.min(1,Math.max(0,v+j)):v+j).toFixed(4)]}))
 return {right:side(),left:side()} // 角色自己的右耳（x<0）、左耳（x>0）
})

