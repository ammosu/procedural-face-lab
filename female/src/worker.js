// worker 入口
let _hg;
self.onmessage=e=>{const m=e.data;let r,t=[];
 if(m.job==='slab'){r=evalSlab(sdfAt(m.age||58),m.ax,m.j0,m.j1);t=[r.buffer];}
 else if(m.job==='verts'){r=processChunk(m.P,m.fast);t=Object.values(r).map(a=>a.buffer);}
 else if(m.job==='hair'){r=genHair(m);t=[r.buffer];}
 else if(m.job==='long'){r=growLong(m.Q,_hg||(_hg=new HairGrid(m.g)),m.w,m.W);t=[r.ids.buffer,r.A.buffer,r.K.buffer,r.S.buffer,r.P.buffer];}
 else if(m.job==='longMerge'){r=mergeLong(m.n,m.parts);t=[r.TA.buffer,r.TK.buffer,r.st.buffer];}
 self.postMessage({id:m.id,r},t);};
