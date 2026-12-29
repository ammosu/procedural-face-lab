// 嘴型參數：獨立種子，不會動到 genes.cjs、ears.cjs 的亂數序列、16 個 dna 與 params。
// 名稱與單人版參數面板的「嘴型」相同（-1..1），bake 時直接寫入同名參數，作用在高模頂點。
let seed=58211
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const N=100,strat=()=>{const v=Array(N);shuffle([...v.keys()]).forEach((p,i)=>{v[p]=(i+random())/N});return v} // 分層抽樣 0..1
// 個人特徵：[最小, 最大]
const SHAPE={
 mWidth:[-.7,.62],      // 嘴寬
 mFull:[-.8,.8],        // 整體唇厚（拆成上下唇後不輸出）
 mRatio:[-.6,.6],       // 上下唇比例，正值上唇較厚（拆成上下唇後不輸出）
 mBow:[-.9,.95],        // 唇峰平緩或明顯
 mPearl:[-.8,.9],       // 唇珠
 mCorner:[-.85,.45],    // 嘴角高低；原表情與年輕臉已偏上揚，範圍略向下
 mCurve:[-.8,.6],       // 唇線弧度
 mPhil:[-.9,1],         // 人中深淺
 mOut:[-.7,.8],         // 唇部前突
 mSeam:[-.7,.8],        // 唇縫深淺
 mEdge:[-.8,.9]         // 唇緣清晰
}
// 左右不對稱：正負各半，再乘上個人的不對稱程度
const SIDE={mTilt:.38,mCornerA:.7,mThickA:.8,mWideA:.8,mShift:.6}
const people=Array.from({length:N},()=>({}))
for(const [k,[a,b]] of Object.entries(SHAPE))strat().forEach((t,i)=>{people[i][k]=a+(b-a)*t})
// 約三成近乎對稱、四成五輕微、其餘較明顯
const level=strat().map(t=>t<.3?.12*t/.3:t<.75?.3+.35*(t-.3)/.45:.7+.3*(t-.75)/.25)
for(const [k,m] of Object.entries(SIDE))strat().forEach((t,i)=>{people[i][k]=(2*t-1)*m*level[i]})
module.exports=people.map(({mFull,mRatio,...p})=>{
 p.mUpper=mFull*.8+mRatio;p.mLower=mFull*.8-mRatio
 // 厚唇的唇珠、前突稍微收斂，避免同時極端
 const c=v=>Math.max(-1,Math.min(1,v)),big=Math.max(0,mFull)
 p.mOut*=1-.35*big;p.mPearl*=1-.3*big
 // 薄上唇若再加前突與唇珠，側面會變成尖嘴
 const thin=Math.max(0,-p.mUpper);if(p.mOut>0)p.mOut*=1-.7*thin;if(p.mPearl>0)p.mPearl*=1-.85*thin
 return Object.fromEntries(Object.entries(p).map(([k,v])=>[k,+c(v).toFixed(4)]))
})
