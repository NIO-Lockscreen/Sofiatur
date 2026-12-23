// Terrace walls round the start (23 December 2026, docs/start-area.md). The laser survey shows where the ground steps up behind a wall (add-start-details.py: data.surveyed.lines, kind
// "terrace"; uphill lies at (-dz,dx) from the way the line runs). The ground mesh has a point every two metres there at best, so a wall of two metres came out as a grass bank, and the verge of the
// road above ran down over it. Here the ground just behind such a wall is lowered to the wall's foot, a strip of ground at the height of the terrace is laid over the hollow, and the wall stands
// between the two as steep as it is. road-surface.js does the ground (carve, strips), world.js draws the stone (drawTerraces).
const LEAST=.45,CARVED=2.35; // a step lower than this stays a bank; how far behind the wall the ground is lowered
export function createTerraces(lines,height,GRID=16){
 const walls=[],cells=new Map(),index=(s,m)=>{for(let i=Math.floor((Math.min(s.ax,s.bx)-m)/GRID);i<=Math.floor((Math.max(s.ax,s.bx)+m)/GRID);i++)for(let j=Math.floor((Math.min(s.az,s.bz)-m)/GRID);j<=Math.floor((Math.max(s.az,s.bz)+m)/GRID);j++){const k=i*65536+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}};
 for(const l of lines){let L=0;const at=[0];for(let i=1;i<l.p.length;i++)at.push(L+=Math.hypot(l.p[i][0]-l.p[i-1][0],l.p[i][1]-l.p[i-1][1]));if(L<3)continue;
  const n=Math.max(3,Math.round(L/1.5)),pts=[];for(let k=0;k<=n;k++){const d=L*k/n;let i=1;while(i<at.length-1&&at[i]<d)i++;const t=(d-at[i-1])/(at[i]-at[i-1]||1),a=l.p[i-1],b=l.p[i];pts.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t});}
  pts.forEach((p,k)=>{const a=pts[Math.max(0,k-1)],b=pts[Math.min(n,k+1)],d=Math.hypot(b.x-a.x,b.z-a.z)||1;p.nx=-(b.z-a.z)/d;p.nz=(b.x-a.x)/d;});
  // the ground's own height at its foot and on the terrace, evened out along the wall
  const foot=pts.map(p=>Math.min(...[.8,1.4,2].map(t=>height(p.x-p.nx*t,p.z-p.nz*t)))),top=pts.map((p,k)=>Math.min(foot[k]+l.h*1.15,Math.max(...[1.2,1.8,2.4].map(t=>height(p.x+p.nx*t,p.z+p.nz*t)))));
  pts.forEach((p,k)=>{const m=a=>(a[Math.max(0,k-1)]+2*a[k]+a[Math.min(n,k+1)])/4;p.foot=m(foot);p.top=m(top);});walls.push({pts,h:l.h});}
 for(const w of walls)for(let k=0;k+1<w.pts.length;k++){const a=w.pts[k],b=w.pts[k+1];index({ax:a.x,az:a.z,bx:b.x,bz:b.z,a,b,w},0);}
 const near=(x,z)=>cells.get(Math.floor(x/GRID)*65536+Math.floor(z/GRID))||[];
 // The first wall on the way from A to B, met from its terrace (side 1), from below (-1) or either (0): how far along (0 to 1) and the wall's top there. Null if there is none.
 function crossing(ax,az,bx,bz,side=0){let best=null;const dx=bx-ax,dz=bz-az,seen=new Set();
  for(const [x,z] of [[ax,az],[bx,bz],[(ax+bx)/2,(az+bz)/2]])for(const s of near(x,z)){if(seen.has(s))continue;seen.add(s);const ex=s.bx-s.ax,ez=s.bz-s.az,d=dx*ez-dz*ex;if(Math.abs(d)<1e-9)continue;const t=((s.ax-ax)*ez-(s.az-az)*ex)/d,u=((s.ax-ax)*dz-(s.az-az)*dx)/d;if(t<0||t>1||u<0||u>1)continue;
   if(s.a.top-s.a.foot<LEAST&&s.b.top-s.b.foot<LEAST)continue;const down=dx*s.a.nx+dz*s.a.nz<0?1:-1;if(side&&down!==side)continue;if(!best||t<best.t)best={t,top:s.a.top+(s.b.top-s.a.top)*u,foot:s.a.foot+(s.b.foot-s.a.foot)*u};}
  return best;}
 // The ground's points close behind a wall: fn(point) → the height it must not pass, or null.
 function hollow(x,z){let low=null;const seen=new Set();for(const [i,j] of [[0,0],[-3,-3],[3,-3],[-3,3],[3,3]])for(const s of near(x+i,z+j)){if(seen.has(s))continue;seen.add(s);const ex=s.bx-s.ax,ez=s.bz-s.az,L2=ex*ex+ez*ez||1,u=((x-s.ax)*ex+(z-s.az)*ez)/L2;if(u<-.02||u>1.02)continue;
   const nx=-ez/Math.sqrt(L2),nz=ex/Math.sqrt(L2),d=(x-s.ax)*nx+(z-s.az)*nz;if(d<-.05||d>CARVED)continue;const c=Math.max(0,Math.min(1,u)),f=s.a.foot+(s.b.foot-s.a.foot)*c;if(s.a.top+(s.b.top-s.a.top)*c-f<LEAST)continue;low=low===null?f:Math.min(low,f);}return low;}
 return {walls,crossing,hollow,any:walls.length>0,LEAST};}
// The stone itself: courses that lean a little into the bank, each block its own shade, and a cap. The colour and the kind of stone are guesses: heights are all that is known.
export function drawTerraces({T,walls,bucket,quad,index}){let n=0;const shade=new T.Color(),rnd=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s);};
 for(const w of walls){const P=w.pts,base=['#8d897d','#989488','#84827a'][Math.floor(rnd(P[0].x,P[0].z)*3)],tone=v=>'#'+shade.set(base).multiplyScalar(v).getHexString();
  const face=(b,a,d,al,at,dl,dt,na,nd)=>{const rows=Math.max(1,Math.min(6,Math.round((Math.max(at-al,dt-dl)-.25)/.5)));for(let j=0;j<rows;j++){const u=j/rows,v=(j+1)/rows,A=(p,l,t,q,f)=>[p.x+q[0]*.1*f,l+(t-l)*f,p.z+q[1]*.1*f];quad(b,A(a,al,at,na,u),A(d,dl,dt,nd,u),A(d,dl,dt,nd,v),A(a,al,at,na,v),tone(.92+.2*rnd(a.x*3.1+j,a.z)));n+=2;}};
  for(let k=0;k+1<P.length;k++){const a=P[k],d=P[k+1];if(!a.strip||!d.strip)continue;const b=bucket(a.x,a.z);face(b,a,d,a.low,a.top+.06,d.low,d.top+.06,[a.nx,a.nz],[d.nx,d.nz]);
   const c=(p,o)=>[p.x+p.nx*o,p.top+.06,p.z+p.nz*o];quad(b,c(a,.1),c(d,.1),c(d,.42),c(a,.42),'#aeaa9d');n+=2;index?.([a.x,a.z],[d.x,d.z],.7);
   // where the wall ends it turns back into the slope
   for(const [p,open] of [[a,k===0||!P[k-1].strip],[d,k+2===P.length||!P[k+2].strip]])if(open&&p.back>.6){const q={x:p.x+p.nx*p.back,z:p.z+p.nz*p.back},t=[0,0];face(b,p,q,p.low,p.top+.05,p.low,p.backY-.02,t,t);}}}
 return n;}
