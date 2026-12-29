
// Identity displacement in millimetres, applied to skin, eyes, teeth and hair.
uniform vec4 dnaA,dnaB,dnaC,dnaD;
float bell(float x){return exp(-x*x);}
vec3 identityShape(vec3 p){
 float a=abs(p.x), y=p.y, f=smoothstep(-48.,9.,p.z), s=sign(p.x);
 float skull=smoothstep(-152.,-92.,y);
 float eye=bell((a-32.)/23.)*bell(y/19.)*f;
 float nose=exp(-pow(a/21.,3.))*bell((y+34.)/19.)*f;
 float mouth=exp(-pow(a/36.,4.))*bell((y+68.)/15.)*f;
 float jaw=smoothstep(-35.,-98.,y)*smoothstep(-140.,-103.,y);
 float cheek=bell((a-48.)/21.)*bell((y+33.)/26.)*smoothstep(-78.,-2.,p.z);
 float chin=bell((y+96.)/21.)*bell(a/33.)*f;
 p.x+=s*(dnaA.z*eye*smoothstep(0.,12.,a)+dnaB.x*nose*a+dnaB.w*mouth*a+dnaC.z*cheek);
 p.y+=dnaB.y*nose+dnaC.x*mouth+dnaC.w*eye*(a-32.)/14.+dnaD.x*mouth*(y+68.);
 p.z+=dnaB.z*nose+dnaC.y*chin+dnaD.y*cheek+dnaD.z*f*bell((y-18.)/12.)*bell((a-30.)/29.);
 p.x*=1.+dnaA.x*skull+dnaA.w*jaw*smoothstep(10.,56.,a);
 p.y*=1.+dnaA.y*skull;
 p.y+=dnaD.w*skull*smoothstep(16.,100.,y);
 return p;
}
