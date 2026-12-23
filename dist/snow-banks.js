// The banks the plough leaves along the roads in December (winter.js, 23 December 2026): a low, lumpy ridge of snow on the kerb, on both sides of every road, that shows a child where the
// road goes. It stops where a road, a path, a driveway, a crossing, a bus stop or a car park opens on to the road, tapers off there, and never comes on to a carriageway.
// The banks are laid while the car drives, in pieces of 160 m round it (createBanks), and taken away again behind it: all 130 km at once took 12 MB and held up the start of the game.
import {roadWidth} from './transit-geometry.js';
import {vnoise,lin} from './look.js';
export const FOOT=.45,CREST=.9,BACK=1.6,STEP=2.4,REACH=12; // metres out from the edge of the asphalt: the foot, the top and the far side of the ridge; how far apart its points are; how far outside a chunk a road's middle may lie and still have a bank in it. The car keeps its
// middle half a metre from the kerb (driving-line.js), so with the foot here its wheels go beside the snow, not through it.
const inRing=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,az]=p[j],[bx,bz]=p[i];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c;}return c;};
// Two indexes: strips (from a to b, r: half the width) and areas, by cells of 16 m. The numbers stand in one list and the cells point into it: a small list for each took 8 MB.
function strips(){const cells=new Map(),all=[];return {add(a,b,r){const own=all.length;all.push(a[0],a[1],b[0]-a[0],b[1]-a[1],r);const m=r+BACK+.5,ux=b[0]-a[0],uz=b[1]-a[1],uu=ux*ux+uz*uz||1;for(let i=Math.floor((Math.min(a[0],b[0])-m)/16);i<=Math.floor((Math.max(a[0],b[0])+m)/16);i++)for(let j=Math.floor((Math.min(a[1],b[1])-m)/16);j<=Math.floor((Math.max(a[1],b[1])+m)/16);j++){const cx=i*16+8-a[0],cz=j*16+8-a[1],t=Math.max(0,Math.min(1,(cx*ux+cz*uz)/uu));if(Math.hypot(cx-t*ux,cz-t*uz)>m+11.4)continue;const k=i*65536+j;let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(own);}},
 // How far (x,z) is outside the nearest strip; less than nothing inside one.
 out(x,z){let d=9;for(const i of cells.get(Math.floor(x/16)*65536+Math.floor(z/16))||[]){const ax=all[i],az=all[i+1],dx=all[i+2],dz=all[i+3],r=all[i+4],t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),e=Math.hypot(x-ax-t*dx,z-az-t*dz)-r;if(e<d)d=e;}return d;}};}
function areas(){const cells=new Map();return {add(p){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z);}for(let i=Math.floor(a/16);i<=Math.floor(c/16);i++)for(let j=Math.floor(b/16);j<=Math.floor(d/16);j++){const k=i*65536+j;let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push({p,a,b,c,d});}},
 has(x,z){const l=cells.get(Math.floor(x/16)*65536+Math.floor(z/16));if(l)for(const q of l)if(x>=q.a&&x<=q.c&&z>=q.b&&z<=q.d&&inRing(q.p,x,z))return true;return false;}};}
// What is already ploughed or trodden round one chunk, as the world has drawn it: list holds chunks of loose triangles {p: positions, bare: how much snow is kept away from each triangle
// (winter.js)}. Every level triangle with some of it is marked in cells of .4 m, and no bank is laid there. So a yard, a platform or a pavement that no list below knows of stays clear.
// A generator, that rests after every few thousand triangles, as lay does.
const CELL=.4,ROOM=14,SIDE=Math.ceil((160+2*ROOM)/CELL);
let cells=null; // one is enough: chunks are laid one after another
export function* groundTaken(list,cx,cz){const grid=cells??=new Uint8Array(SIDE*SIDE);grid.fill(0);const x0=cx-80-ROOM,z0=cz-80-ROOM;let n=0;
 for(const {p,bare} of list)for(let t=0;t<bare.length;t++){if(!bare[t])continue;if(++n%3000===0)yield;const o=9*t,ax=(p[o]-x0)/CELL,az=(p[o+2]-z0)/CELL,bx=(p[o+3]-x0)/CELL,bz=(p[o+5]-z0)/CELL,dx=(p[o+6]-x0)/CELL,dz=(p[o+8]-z0)/CELL,
   lx=Math.min(ax,bx,dx),hx=Math.max(ax,bx,dx),lz=Math.min(az,bz,dz),hz=Math.max(az,bz,dz);if(hx<0||hz<0||lx>SIDE||lz>SIDE)continue;
  const ux=bx-ax,uz=bz-az,vx=dx-ax,vz=dz-az,flat=ux*vz-uz*vx;if(Math.abs(flat)<2.5)continue; // twice its area from above, in cells: a post or the side of a box is no ground
  const uy=p[o+4]-p[o+1],vy=p[o+7]-p[o+1];if((uy*vz-uz*vy)**2+(ux*vy-uy*vx)**2>3*flat*flat*CELL*CELL)continue; // steeper than 60 degrees
  const s=1/flat;for(let j=Math.max(0,Math.ceil(lz-.5));j<=Math.min(SIDE-1,hz-.5);j++)for(let i=Math.max(0,Math.ceil(lx-.5));i<=Math.min(SIDE-1,hx-.5);i++){const qx=i+.5-ax,qz=j+.5-az,v=(ux*qz-uz*qx)*s,u=(qx*vz-qz*vx)*s;if(u>=0&&v>=0&&u+v<=1)grid[j*SIDE+i]=1;}}
 return (x,z)=>{const i=Math.floor((x-x0)/CELL),j=Math.floor((z-z0)/CELL);return i>=0&&j>=0&&i<SIDE&&j<SIDE&&grid[j*SIDE+i]===1;};}

// segments: the drawn centre lines [a, b, width]; top(x,z): the height of the road and its kerb there or null; asphalt(x,z,y): the same for the carriageway alone, which is wider than its line
// says where two roads or a turning lane run together; ground(x,z): of what is drawn beside it; paths: [a, b, width], ways: {p, w}, turning: {p, rad}; taken(x,z of a chunk's middle): what
// groundTaken gives for it. Returns {places: [{x, z, key}], lay(key)}: lay is a generator that rests between one road and the next, so that a frame need not wait for a whole chunk, and gives
// loose triangles {x, z, p (positions), c (colours), n, metres, triangles} at the end.
export function createBanks({data,segments,top,ground,asphalt=()=>null,paths=[],ways=[],turning=[],lakeAt=()=>null,taken=null}){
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
 const tones=['#d3dae3','#f3f6fb','#e9eef6'].map(lin);
 // Segments that follow on from each other are one line, so that the ridge goes round a bend without a gap. Each line's points, and which of them lie in or near each chunk: line, from, to, and the next line.
 const joined=[];for(const [a,b,w] of segments){const l=joined.at(-1);if(l&&l.w===w&&l.p.at(-1)===a)l.p.push(b);else joined.push({p:[a,b],w});}
 const lines=[],near=new Map();for(const {p,w} of joined){const at=[];for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/STEP));for(let k=0;k<n;k++)at.push(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n);}at.push(...p.at(-1));
  const line=lines.push({at:Float64Array.from(at),w})-1;for(let i=0;2*i<at.length;i++)for(let u=Math.floor((at[2*i]-REACH)/160);u<=Math.floor((at[2*i]+REACH)/160);u++)for(let v=Math.floor((at[2*i+1]-REACH)/160);v<=Math.floor((at[2*i+1]+REACH)/160);v++){
    const key=u*4096+v;let l=near.get(key);if(!l)near.set(key,l=[]);const n=l.length;if(n&&l[n-3]===line&&l[n-1]>=i-1)l[n-1]=i;else l.push(line,i,i);}}
 const places=[...near.keys()].map(key=>{const u=Math.round(key/4096),v=key-u*4096;return {x:u*160+80,z:v*160+80,key};});
 function* lay(key){const u=Math.round(key/4096),v=key-u*4096,out={x:u*160+80,z:v*160+80,p:new Float32Array(9216),c:new Float32Array(9216),n:0,metres:0,triangles:0},used=taken?yield* taken(out.x,out.z):()=>false;
  const put=(P,h,t)=>{if(out.n+3>out.p.length)for(const k of ['p','c']){const q=new Float32Array(out[k].length*2);q.set(out[k]);out[k]=q;}const n=out.n;out.p[n]=P[0];out.p[n+1]=P[1]+h;out.p[n+2]=P[2];out.c[n]=t[0];out.c[n+1]=t[1];out.c[n+2]=t[2];out.n=n+3;};
  const mine=near.get(key)||[];for(let e=0;e<mine.length;e+=3){const from=mine[e+1],to=mine[e+2],{at,w}=lines[mine[e]],N=at.length/2,i0=Math.max(0,from-5),i1=Math.min(N-1,to+5); // a few points more at both ends: a ridge tapers off where it ends, not where the chunk does
   for(const side of [-1,1]){let run=[];
    const end=()=>{const m=run.length-1;if(m>2)for(let i=0;i<m;i++){const A=run[i],B=run[i+1];if(A.i<from||A.i>to||Math.floor(A[1][0]/160)!==u||Math.floor(A[1][2]/160)!==v)continue;
       const ha=A.h*Math.min(1,i/1.6,(m-i)/1.6),hb=B.h*Math.min(1,(i+1)/1.6,(m-i-1)/1.6);out.metres+=Math.hypot(B[1][0]-A[1][0],B[1][2]-A[1][2]);out.triangles+=4;
       for(let q=0;q<2;q++){const a0=q===1?ha:0,b0=q===1?hb:0,a1=q===0?ha:0,b1=q===0?hb:0,t=tones[q],s=tones[q+1];put(A[q],a0,t);put(B[q],b0,t);put(B[q+1],b1,s);put(A[q],a0,t);put(B[q+1],b1,s);put(A[q+1],a1,s);}}
     run=[];};
    for(let i=i0;i<=i1;i++){const a=2*Math.max(0,i-1),b=2*Math.min(N-1,i+1),l=Math.hypot(at[b]-at[a],at[b+1]-at[a+1])||1,nx=-(at[b+1]-at[a+1])/l*side,nz=(at[b]-at[a])/l*side,x=at[2*i],z=at[2*i+1],P=[FOOT,CREST,BACK].map(o=>[x+nx*(w/2+o),z+nz*(w/2+o)]),mid=w/2+1.25;
     if(!P.every(([u,v])=>free(u,v)&&!used(u,v))||used(x+nx*mid,z+nz*mid)){end();continue;}
     const y0=top(...P[0])??ground(...P[0]),y2=ground(...P[2]),y1=Math.max(top(...P[1])??-1e9,ground(...P[1]));if(!(Math.abs(y2-y0)<1.1&&Math.abs(y1-y0)<.6)){end();continue;} // not along a wall, a cutting or a bridge
     if([[...P[0],y0],[...P[1],y1],[...P[2],y2]].some(q=>asphalt(...q)!==null)){end();continue;}
     const last=run.at(-1);if(last&&(asphalt((last[0][0]+P[0][0])/2,(last[0][2]+P[0][1])/2,(last[0][1]+y0)/2)!==null||P.some(([u,v],k)=>[.25,.5,.75].some(f=>used(last[k][0]+(u-last[k][0])*f,last[k][2]+(v-last[k][2])*f)))))end();
     const n=vnoise(P[1][0]/2.7+9.1,P[1][1]/2.7+4.3),m=vnoise(P[1][0]/17+1.7,P[1][1]/17+8.2),r=[[P[0][0],y0-.03,P[0][1]],[P[1][0],y1,P[1][1]],[P[2][0],y2-.06,P[2][1]]];r.h=.16+.2*n+.16*m;r.i=i;run.push(r);}
    end();}
   yield;}
  out.p=out.p.slice(0,out.n);out.c=out.c.slice(0,out.n);return out;}
 return {places,lay};}
// All of them at once, for the tests.
export function layBanks(options){const banks=createBanks(options),chunks=[];let metres=0,triangles=0;for(const {key} of banks.places){const job=banks.lay(key);let r;do r=job.next();while(!r.done);if(r.value.n){chunks.push(r.value);metres+=r.value.metres;triangles+=r.value.triangles;}}
 return {chunks,metres:Math.round(metres),triangles};}
// The banks round the car. mesh(chunk) makes what is drawn of one laid chunk and drop(mesh) takes it away. update(x,z) once a frame: a chunk is laid when the car comes within MAKE metres of its
// middle, over as many frames as it takes at PACE ms each, is seen within SEEN, and is taken away past LEAVE. After a jump to another place, and while loading, those round the car come at once.
export const SEEN=270,MAKE=330,LEAVE=380,PACE=1.5;
export function createPlough({banks,mesh,drop,now=()=>performance.now()}){
 const made=new Map(),far=(q,x,z)=>Math.hypot(q.x-x,q.z-z);let job=null;
 const place=q=>made.set(q.key,{q,m:null}),done=(q,r)=>{const h=made.get(q.key);if(h&&r.n)h.m=mesh(r);};
 const whole=q=>{place(q);const g=banks.lay(q.key);let r;do r=g.next();while(!r.done);done(q,r.value);};
 function update(x,z){for(const [k,h] of made)if(far(h.q,x,z)>LEAVE){if(h.m)drop(h.m);made.delete(k);if(job?.q===h.q)job=null;}else if(h.m)h.m.visible=far(h.q,x,z)<SEEN;
  let next=null,d=MAKE;for(const q of banks.places)if(!made.has(q.key)){const e=far(q,x,z);if(e<d){d=e;next=q;}}
  if(d<SEEN-60){if(job){made.delete(job.q.key);job=null;}for(const q of banks.places)if(!made.has(q.key)&&far(q,x,z)<SEEN)whole(q);update(x,z);return;}
  if(!job&&next){place(next);job={q:next,g:banks.lay(next.key)};}
  if(job){const t=now();let r;do r=job.g.next();while(!r.done&&now()-t<PACE);if(r.done){done(job.q,r.value);job=null;}}}
 function clear(){for(const h of made.values())if(h.m)drop(h.m);made.clear();job=null;}
 return {update,clear,made};}
