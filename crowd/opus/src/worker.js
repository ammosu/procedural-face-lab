// worker 入口
self.onmessage=e=>{const m=e.data;let r,t=[];
 if(m.job==='slab'){r=evalSlab(sdfAt(58),m.ax,m.j0,m.j1);t=[r.buffer];}
 else if(m.job==='verts'){r=processChunk(m.P,m.fast);t=Object.values(r).map(a=>a.buffer);}
 else if(m.job==='hair'){r=genHair(m);t=[r.buffer];}
 self.postMessage({id:m.id,r},t);};
