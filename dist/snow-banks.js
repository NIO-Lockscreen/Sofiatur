// The banks the plough leaves along the roads in December (winter.js, 23 December 2026): a low, lumpy ridge of snow on the kerb, on both sides of every road, that shows a child where the
// road goes. It stops where a road, a path, a driveway, a crossing, a bus stop or a car park opens on to the road, tapers off there, and never comes on to a carriageway.
// layBanks returns loose triangles per 160 m chunk: {x, z, p (positions), c (colours)}. They are made when winter comes, not before.
import {roadWidth} from './transit-geometry.js';
import {vnoise,lin} from './look.js';
export const FOOT=.45,CREST=.9,BACK=1.6,STEP=2.4; // metres out from the edge of the asphalt: the foot, the top and the far side of the ridge; how far apart its points are. The car keeps its
// middle half a metre from the kerb (driving-line.js), so with the foot here its wheels go beside the snow, not through it.
const inRing=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,az]=p[j],[bx,bz]=p[i];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c;}return c;};
// Two indexes: strips [a, b, half the width] and areas, by cells of 16 m.
function strips(){const cells=new Map();return {add(a,b,r){const m=r+BACK+.5,ux=b[0]-a[0],uz=b[1]-a[1],uu=ux*ux+uz*uz||1;for(let i=Math.floor((Math.min(a[0],b[0])-m)/16);i<=Math.floor((Math.max(a[0],b[0])+m)/16);i++)for(let j=Math.floor((Math.min(a[1],b[1])-m)/16);j<=Math.floor((Math.max(a[1],b[1])+m)/16);j++){const cx=i*16+8-a[0],cz=j*16+8-a[1],t=Math.max(0,Math.min(1,(cx*ux+cz*uz)/uu));if(Math.hypot(cx-t*ux,cz-t*uz)>m+11.4)continue;const k=i*65536+j;let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push([a[0],a[1],ux,uz,r]);}},
 // How far (x,z) is outside the nearest strip; less than nothing inside one.
 out(x,z){let d=9;for(const [ax,az,dx,dz,r] of cells.get(Math.floor(x/16)*65536+Math.floor(z/16))||[]){const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),e=Math.hypot(x-ax-t*dx,z-az-t*dz)-r;if(e<d)d=e;}return d;}};}
function areas(){const cells=new Map();return {add(p){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z);}for(let i=Math.floor(a/16);i<=Math.floor(c/16);i++)for(let j=Math.floor(b/16);j<=Math.floor(d/16);j++){const k=i*65536+j;let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push({p,a,b,c,d});}},
 has(x,z){const l=cells.get(Math.floor(x/16)*65536+Math.floor(z/16));if(l)for(const q of l)if(x>=q.a&&x<=q.c&&z>=q.b&&z<=q.d&&inRing(q.p,x,z))return true;return false;}};}
// segments: the drawn centre lines [a, b, width]; top(x,z): the height of the road and its kerb there or null; asphalt(x,z,y): the same for the carriageway alone, which is wider than its line
// says where two roads or a turning lane run together; ground(x,z): of what is drawn beside it; paths: [a, b, width], ways: {p, w}, turning: {p, rad}.
export function layBanks({data,segments,top,ground,asphalt=()=>null,paths=[],ways=[],turning=[],lakeAt=()=>null}){
 const roads=strips(),open=strips(),shut=areas(),S=data.street||{},byId=new Map(data.roads.map(r=>[String(r.id),r]));
 for(const [a,b,w] of segments)roads.add(a,b,w/2);
 for(const [a,b,w] of paths)open.add(a,b,w/2+.5);
 for(const {p,w} of ways)for(let i=1;i<p.length;i++)open.add(p[i-1],p[i],w/2+.7);
 for(const c of S.crossings||[]){const h=roadWidth(byId.get(String(c.r))||{type:'residential'})/2+2.5;open.add([c.p[0]-c.n[0]*h,c.p[1]-c.n[1]*h],[c.p[0]+c.n[0]*h,c.p[1]+c.n[1]*h],2.6);}
 for(const s of data.stops||[])open.add(s.p,s.p,9);
 for(const t of turning)open.add(t.p,t.p,t.rad+1);
 for(const r of data.rails||[])for(let i=1;i<r.p.length;i++)open.add(r.p[i-1],r.p[i],1.8);
 for(const b of data.buildings)if(b.p.length>3)shut.add(b.p);
 for(const p of [...data.areas.filter(a=>a.type==='parking').map(a=>a.p),...(data.roadside?.parking||[]).map(a=>a.p),...(data.schoolyard?.lots||[]).map(a=>a.p),...(data.schoolyard?.paved||[]).map(a=>a.p)])shut.add(p);
 const free=(x,z)=>roads.out(x,z)>FOOT-.05&&open.out(x,z)>0&&!shut.has(x,z)&&!lakeAt(x,z);
 // Plain numbers into typed arrays that grow: there are half a million of them, and an iPad makes them while the game loads.
 const put=(c,P,h,t)=>{if(c.n+3>c.p.length){const p=new Float32Array(c.p.length*2),q=new Float32Array(c.p.length*2);p.set(c.p);q.set(c.c);c.p=p;c.c=q;}const n=c.n;c.p[n]=P[0];c.p[n+1]=P[1]+h;c.p[n+2]=P[2];c.c[n]=t[0];c.c[n+1]=t[1];c.c[n+2]=t[2];c.n=n+3;};
 const chunks=new Map(),tones=['#d3dae3','#f3f6fb','#e9eef6'].map(lin);let metres=0,triangles=0;
 // Segments that follow on from each other are one line, so that the ridge goes round a bend without a gap.
 const lines=[];for(const [a,b,w] of segments){const l=lines.at(-1);if(l&&l.w===w&&l.p.at(-1)===a)l.p.push(b);else lines.push({p:[a,b],w});}
 for(const {p,w} of lines){const at=[];for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/STEP));for(let k=0;k<n;k++)at.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}at.push(p.at(-1));
  for(const side of [-1,1]){let run=[];
   const end=()=>{const m=run.length-1;if(m>2)for(let i=0;i<m;i++){const A=run[i],B=run[i+1],ha=A.h*Math.min(1,i/1.6,(m-i)/1.6),hb=B.h*Math.min(1,(i+1)/1.6,(m-i-1)/1.6);
      const x=Math.floor(A[1][0]/160),z=Math.floor(A[1][2]/160),k=x*4096+z;let c=chunks.get(k);if(!c)chunks.set(k,c={x:x*160+80,z:z*160+80,p:new Float32Array(4608),c:new Float32Array(4608),n:0});metres+=Math.hypot(B[1][0]-A[1][0],B[1][2]-A[1][2]);triangles+=4;
      for(let q=0;q<2;q++){const a0=q===1?ha:0,b0=q===1?hb:0,a1=q===0?ha:0,b1=q===0?hb:0,t=tones[q],u=tones[q+1];put(c,A[q],a0,t);put(c,B[q],b0,t);put(c,B[q+1],b1,u);put(c,A[q],a0,t);put(c,B[q+1],b1,u);put(c,A[q+1],a1,u);}}
    run=[];};
   for(let i=0;i<at.length;i++){const a=at[Math.max(0,i-1)],b=at[Math.min(at.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*side,nz=(b[0]-a[0])/l*side,[x,z]=at[i],P=[FOOT,CREST,BACK].map(o=>[x+nx*(w/2+o),z+nz*(w/2+o)]);
    if(!P.every(([u,v])=>free(u,v))){end();continue;}
    const y0=top(...P[0])??ground(...P[0]),y2=ground(...P[2]),y1=Math.max(top(...P[1])??-1e9,ground(...P[1]));if(!(Math.abs(y2-y0)<1.1&&Math.abs(y1-y0)<.6)){end();continue;} // not along a wall, a cutting or a bridge
    const last=run.at(-1);if([[...P[0],y0],[...P[1],y1],[...P[2],y2]].some(q=>asphalt(...q)!==null)){end();continue;}if(last&&asphalt((last[0][0]+P[0][0])/2,(last[0][2]+P[0][1])/2,(last[0][1]+y0)/2)!==null)end();
    const n=vnoise(P[1][0]/2.7+9.1,P[1][1]/2.7+4.3),m=vnoise(P[1][0]/17+1.7,P[1][1]/17+8.2),r=[[P[0][0],y0-.03,P[0][1]],[P[1][0],y1,P[1][1]],[P[2][0],y2-.06,P[2][1]]];r.h=.16+.2*n+.16*m;run.push(r);}
   end();}}
 for(const c of chunks.values()){c.p=c.p.slice(0,c.n);c.c=c.c.slice(0,c.n);}
 return {chunks:[...chunks.values()],metres:Math.round(metres),triangles};}
