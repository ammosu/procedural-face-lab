// Fixed seed, stratified sampling across all 100 identities.
let seed=712304
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pop=Array.from({length:100},(_,id)=>({id:id+1,dna:[]}))
for(const scale of [.125,.075,3.65,.17,.31,5.2,7.0,.24,4.2,8.2,5.3,2.2,.30,5.8,4,9]){
 let order=pop.slice()
 for(let i=99;i>0;i--){let j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 order.forEach((p,i)=>p.dna.push(+(((i+random())/50-1)*scale).toFixed(5)))
}
const r=(a,b)=>+(a+random()*(b-a)).toFixed(3)
for(const p of pop){
 let age=19+((p.id*23+9)%63),tone=(p.id*5+Math.floor(p.id/6))%6
 p.params={age,tone,iris:Math.floor(random()*5),hairCol:tone>=4?p.id%2:Math.floor(random()*4),hairLen:r(.3,2.25),gray:r(.4,1.4),hair:random()<.13?.02:r(.67,1),beard:random()<.3?0:r(.12,1.5),pores:r(.7,1.7),freckle:r(.1,2.1),red:r(.48,1.35),oil:r(.14,.68),asym:r(-.16,.17),squint:r(-.12,.41),raise:r(-.44,.5),frown:r(0,.36),smile:r(-.23,.53),pucker:r(-.16,.22),wide:r(-.24,.29),exposure:1.11+tone*.053}
}
module.exports=pop


