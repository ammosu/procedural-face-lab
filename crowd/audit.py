"""檢查 100 個網格、耳朵與嘴型差異、左右不對稱，並（若有修改前備份）確認原身分與耳朵資料未變。"""
from pathlib import Path
import numpy as np, json, hashlib
base=Path('data')
manifest=json.load(open('population.json',encoding='utf8'))
N,E=manifest['info']['N'],manifest['info']['earN']
raw=np.stack([np.fromfile(base/f'{i}.bin',dtype='<i2') for i in range(1,101)])
assert raw.shape==(100,N*3+E)
geo=raw[:,:N*3].reshape(100,N,3)/100
assert np.fromfile(base/'indices.bin',dtype='<u2').max()<N
w=raw[:,N*3:]
assert w.min()>=0 and (w//128).max()<=127
def pairs(d):
    f=d.reshape(100,-1);g=f@f.T;s=np.diag(g)
    return np.sqrt(np.maximum(s[:,None]+s-2*g,0)[np.tril_indices(100,-1)]/d.shape[1])
def norm(d):
    v=d-d.mean(1,keepdims=True);return v/np.sqrt((v*v).sum(2).mean(1))[:,None,None]
d=geo[:,:N-432]
idx=np.tril_indices(100,-1);s=pairs(d);n=pairs(norm(d));k=int(s.argmin())
# 耳朵：取 100 人圖塊權重都為滿的頂點，置中後比較；另做去除大小的比較
full=(w//128>=126).all(0)
ear={}
for name,sel in (('right',geo[0,:E,0]<0),('left',geo[0,:E,0]>0)):
    q=geo[:,:E][:,full&sel];c=q-q.mean(1,keepdims=True);p=pairs(c)
    h=np.ptp(q[:,:,1],axis=1)
    ear[name]={'vertices':int(q.shape[1]),'minMm':p.min(),'medianMm':np.median(p),'maxMm':p.max(),'minShapeOnly':pairs(norm(q)).min(),'heightMm':[h.min(),np.median(h),h.max()]}
same=None;earMove=None
for orig in map(Path,('dev/orig','../dev/orig/crowd')):
    if not (orig/'population.json').exists(): continue
    m=json.load(open(orig/'population.json',encoding='utf8'));o=m['pop']
    same=len(o)==100 and all(a['id']==b['id'] and a['dna']==b['dna'] and a['params']==b['params'] and a.get('ear',b['ear'])==b['ear'] for a,b in zip(o,manifest['pop']))
    assert same
    if m['info'].get('earN')==E: # 耳部頂點排在最前面，可直接逐點比較（mm）
        old=np.stack([np.fromfile(orig/'data'/f'{i}.bin',dtype='<i2')[:E*3] for i in range(1,101)]).reshape(100,E,3)/100
        earMove=float(np.abs(old-geo[:,:E]).max())
    break
# 嘴型參數：平均應接近 0，左右偏向各約一半
mk=list(manifest['pop'][0]['mouth']);mv=np.array([[p['mouth'][k] for k in mk] for p in manifest['pop']])
c=np.abs(np.corrcoef(mv.T)-np.eye(len(mk)))
mouth={'different':len({tuple(r) for r in mv}),'mean':dict(zip(mk,mv.mean(0).round(3).tolist())),
 'tiltLeftRight':[int((mv[:,mk.index('mTilt')]<0).sum()),int((mv[:,mk.index('mTilt')]>0).sum())],
 'nearSymmetric':int((np.abs(mv[:,[mk.index(k) for k in ('mTilt','mCornerA','mThickA','mWideA','mShift')]]).max(1)<.12).sum())}
assert mouth['different']==100 and abs(mouth['mean']['mTilt'])<.03
audit={'count':100,'differentPortraits':len({hashlib.sha256((base/f'{i}.webp').read_bytes()).digest() for i in range(1,101)}),
 'comparisons':len(s),'minMm':s.min(),'medianMm':np.median(s),'maxMm':s.max(),'nearest':[int(idx[0][k])+1,int(idx[1][k])+1],'minNormalized':n.min(),
 'mouth':mouth,'earVertexMaxChangeMm':earMove,'ear':ear,'differentEars':len({json.dumps(p['ear'],sort_keys=True) for p in manifest['pop']}),
 'asymmetric':sum(p['ear']['left']!=p['ear']['right'] for p in manifest['pop']),'identityUnchanged':same}
assert n.min()>0 and audit['differentPortraits']==100 and audit['differentEars']==100
print(json.dumps(audit,indent=2,default=float))
Path('audit.json').write_text(json.dumps(audit,indent=2,default=float))
