import {createRoadGeometry,KERB,KERB_DROP} from './road-geometry.js';
import {fineGround} from './fine-ground.js';
import {createTerraces} from './terraces.js';
// The drawn road, built from the shared road geometry (road-geometry.js): continuous level ribbons along every road, a paved
// patch with curb returns at every junction, a kerb band along the outer edges. The world renders exactly these primitives and
// the car rides on them, so it cannot sink below the road where the terrain bends between two map nodes.
// The ground follows the road: vertices of the 8 m ground grid are lowered where they would poke through, and verge strips slope from the
// kerb edge down to the ground where the road stands above it.
// Primitives are kept as plain numbers (class, road index, corner count, corners as x,y,z); paint() hands them to the renderer and
// quads/extra/verges give them as objects {road,kerb,x,z,corners} for checks. Classes: 0 asphalt, 1 kerb band, 2 island grass, 3 verge, 4 steep patch triangle.
const QS=[[.5,.6],[.5,1],[.2,1],[.8,1]],GRID=8,SLOPE=.6,CLEAR=.16; // ground grid, verge batter (rise per metre out), how far below the kerb top the ground must lie
const WARP=4,STEEP=1,WEDGE=24,CUT_AT=[1.2,3.6];
const FILL_FLAT=4,FILL_SLOPE=.18,FILL_REACH=12,FILL_MAX=3.5,FILL_LAKE=20; // raising the ground beside a road: flat shoulder, then the fall per metre, its reach, the most it is raised, and how far it stays off a lake
const FINE_FLAT=.7,FINE_FILL=.9,FINE_CUT=2.2; // the same beside a road where the ground is surveyed
const CUT_FLAT=1.5,CUT_LIP=.3,CUT_SLOPE=.9,CUT_REACH=10; // a cutting beside a road: the shoulder beyond the half width, how far over the road it may stand, the rise per metre, its reach
const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,az]=p[j],[bx,bz]=p[i];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c;}return c;};
const edgeDist=(p,x,z)=>{let m=Infinity;for(let i=0;i<p.length-1;i++){const [ax,az]=p[i],[bx,bz]=p[i+1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(x-ax-t*dx,z-az-t*dz));}return m;}; // ribbon tilt length at a steep corner, its slope limit, wedge reach from the node, and the lateral offsets checked beside an arm
// Least-squares plane through the patches of one cluster (node levels and every arm's mouth level): the fans' heights follow it, so overlapping patches
// (the lanes of a split road meeting a roundabout) lie in one plane and the surface shades smoothly.
function fitPlane(list){
 const pts=[];for(const pt of list){pts.push([pt.x,pt.z,pt.level,3]);for(const m of pt.mouths)pts.push([(m.R[0]+m.L[0])/2,(m.R[1]+m.L[1])/2,m.arm.mouthY,1]);}
 const sw=pts.reduce((a,p)=>a+p[3],0),mx=pts.reduce((a,p)=>a+p[0]*p[3],0)/sw,mz=pts.reduce((a,p)=>a+p[1]*p[3],0)/sw,my=pts.reduce((a,p)=>a+p[2]*p[3],0)/sw;
 let a=1e-3,b=0,c=1e-3,d=0,e=0;for(const [x,z,y,w] of pts){const dx=x-mx,dz=z-mz,dy=y-my;a+=w*dx*dx;b+=w*dx*dz;c+=w*dz*dz;d+=w*dx*dy;e+=w*dz*dy;}
 const det=a*c-b*b,gx=(d*c-e*b)/det,gz=(a*e-b*d)/det;return (x,z)=>my+gx*(x-mx)+gz*(z-mz);
}
// Patches within 9 m of each other form a cluster.
function clusterPlanes(patches){
 const parent=new Map(patches.map(p=>[p,p])),find=p=>{while(parent.get(p)!==p)p=parent.get(p);return p;},cells=new Map();
 for(const p of patches){const k=Math.floor(p.x/9)+','+Math.floor(p.z/9);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p);}
 for(const p of patches)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of cells.get((Math.floor(p.x/9)+i)+','+(Math.floor(p.z/9)+j))||[])if(q!==p&&Math.hypot(p.x-q.x,p.z-q.z)<9)parent.set(find(q),find(p));
 const groups=new Map();for(const p of patches){const r=find(p);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(p);}
 const plane=new Map();for(const l of groups.values()){const f=fitPlane(l);for(const p of l)plane.set(p,f);}return plane;
}
// The lane lines of Byåsveien, the one road with a centre line in the game (22 December 2026; docs/street-details.md): each point is where a road photo of July 2025 shows
// the pattern, and a place on the road takes the nearest one. short: yellow dashes of 3 m with 1 m between, no edge lines; long: 9 m with 3 m between; double: two unbroken
// yellow lines; long and double have white edge lines. Points marked 0 lie where the photos show fresh asphalt without lines: there the pattern of the road beside it is an estimate.
export const LINES=[...[[1565,-703],[1540,-450],[1513,-298],[1516,-122],[1541,-5],[1477,181],[1409,271],[1321,331],[1295,361]].map(p=>[...p,'short']),
 ...[[1267,390],[1247,418],[1204,467],[1151,569],[1122,627],[1084,736],[1058,795],[1030,865],[910,1111],[867,1154],[811,1191],[712,1242],[673,1253],[416,1259],[336,1256],[248,1259],[209,1268],
  [190,1274,0],[152,1289,0],[116,1306,0],[61,1346,0],[-26,1434],[-66,1481],[-121,1563],[-172,1627],[-227,1708],[-280,1770]].map(([x,z])=>[x,z,'long']),
 ...[[1012,923],[994,1001],[962,1050],[935,1080],[640,1258],[594,1265],[536,1266],[496,1262],[456,1261],[28,1375],[-1,1403]].map(p=>[...p,'double'])];
const lineAt=(x,z)=>{let best=null,m=Infinity;for(const q of LINES){const d=(q[0]-x)**2+(q[1]-z)**2;if(d<m){m=d;best=q;}}return best[2];};
// What is painted in every 12 m: for which patterns, how far from the centre line, half the width, and the pieces (1.5 m at most, so that they follow the road).
const RUN=(...ends)=>ends.flatMap(([a,b])=>{const n=Math.ceil((b-a)/1.5),d=(b-a)/n;return Array.from({length:n},(_,k)=>[a+k*d,a+(k+1)*d]);});
const PAINT=[[['short'],[0],.065,'centre',RUN([0,3],[4,7],[8,11])],[['long'],[0],.065,'centre',RUN([0,9])],[['double'],[.13,-.13],.055,'centre',RUN([0,12])],[['long','double'],null,.06,'edge',RUN([0,12])]];
export function createRoadSurface(roads,height,data,tune={}){
 const geo=createRoadGeometry(data||{roads,edges:[],nodes:{}},height,tune),R=geo.roads;
 // Steep corners: where two neighbouring arms leave at levels too far apart for the short curb return between them (a step face), the corner takes the mean of the
 // two levels and each arm's ribbon tilts into it over its first WARP metres: a slope instead of a wall. wL/wR: level change of an arm's left/right mouth corner.
 for(const pt of geo.patches){for(const a of pt.arms)a.wL=a.wR=0;
  // A lane that ends on a roundabout tilts into the ring's plane over its last metres: its mouth corners take the plane's level.
  if(pt.round){for(const a of pt.arms){if(!a.mouth||!a.chain)continue;const pl=pt.round.plane,X=pt.x+a.d[0]*a.t,Z=pt.z+a.d[1]*a.t;a.wL=pl(X-a.d[1]*a.w,Z+a.d[0]*a.w)-a.mouthY;a.wR=pl(X+a.d[1]*a.w,Z-a.d[0]*a.w)-a.mouthY;}continue;}
  for(const ch of pt.chains){const q=ch.pts;let len=0;for(let k=1;k<q.length;k++)len+=Math.hypot(q[k][0]-q[k-1][0],q[k][1]-q[k-1][1]);
   if(ch.A!==ch.B&&Math.abs(ch.B.mouthY-ch.A.mouthY)>(tune.steep??STEEP)*Math.max(len,.3)){const m=(ch.A.mouthY+ch.B.mouthY)/2;ch.A.wL=m-ch.A.mouthY;ch.B.wR=m-ch.B.mouthY;}}}
 const ease=x=>{x=Math.max(0,Math.min(1,x));return 1-x*x*(3-2*x);};
 const warpLen=rb=>Math.max(.5,Math.min(WARP,(rb.s1-rb.s0)/2)),warped=(a)=>a&&(a.wL||a.wR);
 // Level change of a ribbon's two edges at station s: [towards its +normal side, towards the other]. The start arm's left mouth corner is on the +normal side, the end arm's right one.
 const ew=[0,0];
 function edgeWarp(rb,s){let p=0,m=0;if(warped(rb.arm0)||warped(rb.arm1)){const L=warpLen(rb);
  if(warped(rb.arm0)){const f=ease((s-rb.s0)/L);p+=f*rb.arm0.wL;m+=f*rb.arm0.wR;}
  if(warped(rb.arm1)){const f=ease((rb.s1-s)/L);p+=f*rb.arm1.wR;m+=f*rb.arm1.wL;}}
  ew[0]=p;ew[1]=m;}
 // Primitives are numbers in growing typed arrays: class, road, corner count, corners (x,y,z each). Drawn triangles (not verges) are also kept apart, nine numbers each with their road,
 // and indexed by the 8 m cells their bounding box touches (buildGrid, once everything is drawn) for heightAt.
 const store=()=>({a:new Float64Array(4096),n:0}),stores={ribbon:store(),patch:store(),verge:store()};
 let T9=new Float64Array(9*8192),TR=new Int32Array(8192),TC=new Uint8Array(8192),TN=0,kind=0; // corners, road and class of every drawn triangle
 const grow=(st,k)=>{const b=new Float64Array(Math.max(st.a.length*2,st.n+k));b.set(st.a.subarray(0,st.n));st.a=b;};
 function addTri(ri,x0,y0,z0,x1,y1,z1,x2,y2,z2){if(TN+9>T9.length){const b=new Float64Array(T9.length*2);b.set(T9);T9=b;const r=new Int32Array(TR.length*2);r.set(TR);TR=r;const c=new Uint8Array(TC.length*2);c.set(TC);TC=c;}
  T9[TN]=x0;T9[TN+1]=y0;T9[TN+2]=z0;T9[TN+3]=x1;T9[TN+4]=y1;T9[TN+5]=z1;T9[TN+6]=x2;T9[TN+7]=y2;T9[TN+8]=z2;TR[TN/9]=ri;TC[TN/9]=kind;TN+=9;}
 function tri(st,cls,ri,x0,y0,z0,x1,y1,z1,x2,y2,z2){if(st.n+12>st.a.length)grow(st,12);const a=st.a,n=st.n;a[n]=cls;a[n+1]=ri;a[n+2]=3;a[n+3]=x0;a[n+4]=y0;a[n+5]=z0;a[n+6]=x1;a[n+7]=y1;a[n+8]=z1;a[n+9]=x2;a[n+10]=y2;a[n+11]=z2;st.n=n+12;kind=cls;if(cls!==3)addTri(ri,x0,y0,z0,x1,y1,z1,x2,y2,z2);}
 function quad(st,cls,ri,x0,y0,z0,x1,y1,z1,x2,y2,z2,x3,y3,z3,flip){if(st.n+15>st.a.length)grow(st,15);const a=st.a,n=st.n;a[n]=flip?cls+8:cls;a[n+1]=ri;a[n+2]=4;a[n+3]=x0;a[n+4]=y0;a[n+5]=z0;a[n+6]=x1;a[n+7]=y1;a[n+8]=z1;a[n+9]=x2;a[n+10]=y2;a[n+11]=z2;a[n+12]=x3;a[n+13]=y3;a[n+14]=z3;st.n=n+15;
  kind=cls;if(cls===3)return;if(flip){addTri(ri,x1,y1,z1,x2,y2,z2,x3,y3,z3);addTri(ri,x1,y1,z1,x3,y3,z3,x0,y0,z0);}else{addTri(ri,x0,y0,z0,x1,y1,z1,x2,y2,z2);addTri(ri,x0,y0,z0,x2,y2,z2,x3,y3,z3);}}
 // Cells of 8 m over a list of boxes: a compressed index (cell -> list of item ids) with the grid origin and size. box(id) returns [x0,z0,x1,z1].
 function gridOf(count,box){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;const b=new Float64Array(4*count+4);
  for(let t=0;t<count;t++){box(t,b,4*t);x0=Math.min(x0,b[4*t]);z0=Math.min(z0,b[4*t+1]);x1=Math.max(x1,b[4*t+2]);z1=Math.max(z1,b[4*t+3]);}
  if(!count)x0=z0=x1=z1=0;
  const GX=Math.floor(x0/8),GZ=Math.floor(z0/8),GW=Math.floor(x1/8)-GX+1,GH=Math.floor(z1/8)-GZ+1,start=new Int32Array(GW*GH+1);
  const each=fn=>{for(let t=0;t<count;t++){const i0=Math.floor(b[4*t]/8)-GX,i1=Math.floor(b[4*t+2]/8)-GX,j1=Math.floor(b[4*t+3]/8)-GZ;for(let j=Math.floor(b[4*t+1]/8)-GZ;j<=j1;j++)for(let i=i0;i<=i1;i++)fn(j*GW+i,t);}};
  each(c=>{start[c+1]++;});for(let c=0;c<GW*GH;c++)start[c+1]+=start[c];
  const ids=new Int32Array(start[GW*GH]),fill=start.slice(0,GW*GH);each((c,t)=>{ids[fill[c]++]=t;});
  return {GX,GZ,GW,GH,start,ids,box:b};}
 let grid=null; // of the drawn triangles
 function buildGrid(){grid=gridOf(TN/9,(t,b,o)=>{const q=9*t;b[o]=Math.min(T9[q],T9[q+3],T9[q+6]);b[o+1]=Math.min(T9[q+2],T9[q+5],T9[q+8]);b[o+2]=Math.max(T9[q],T9[q+3],T9[q+6]);b[o+3]=Math.max(T9[q+2],T9[q+5],T9[q+8]);});
  // Per cell: the first road with a drawn triangle in it, and whether there are several: a verge asks heightAt only where a road other than its own could be.
  const {GW,GH,start,ids}=grid;grid.multi=new Uint8Array(GW*GH);grid.first=new Int32Array(GW*GH).fill(-1);for(let c=0;c<GW*GH;c++){let r=-1;for(let k=start[c];k<start[c+1];k++){const v=TR[ids[k]];if(r<0){r=v;grid.first[c]=v;}else if(v!==r){grid.multi[c]=1;break;}}}}
 // The ground grid: terrain heights at its vertices (cached) and how far each is lowered.
 const tr=data?.terrain,LX=tr?Math.round((tr.nx-1)*tr.step/GRID)+1:0,LZ=tr?Math.round((tr.nz-1)*tr.step/GRID)+1:0;
 // Round the start the ground has a finer mesh (fine-ground.js, 23 December 2026). Its points on the 8 m grid are the grid's own; the others are numbered on after them (from N0): ids[k] is the
 // number of the mesh's point k, ex/ez are the places of the added ones, spots lists those by 8 m cell.
 const fine=tr?fineGround(tr):null,N0=LX*LZ,ids=fine?new Int32Array(fine.count):null,ex=[],ez=[],spots=new Map();
 if(fine)for(let k=0;k<fine.count;k++){const x=fine.px[k],z=fine.pz[k],u=(x-tr.x0)/GRID,v=(z-tr.z0)/GRID;if(Number.isInteger(u)&&Number.isInteger(v)){ids[k]=v*LX+u;continue;}
  ids[k]=N0+ex.length;const c=Math.floor(v)*LX+Math.floor(u);if(!spots.has(c))spots.set(c,[]);spots.get(c).push(ids[k]);ex.push(x);ez.push(z);}
 const N1=N0+ex.length,delta=tr?new Float32Array(N1):null,tv=tr?new Float32Array(N1).fill(NaN):null,xOf=a=>a<N0?tr.x0+(a%LX)*GRID:ex[a-N0],zOf=a=>a<N0?tr.z0+Math.floor(a/LX)*GRID:ez[a-N0];
 const vT=idx=>{if(Number.isNaN(tv[idx]))tv[idx]=height(xOf(idx),zOf(idx));return tv[idx];};
 // The drawn triangle of the ground under (x,z): L = its three points and their weights. False beyond the map.
 const L=new Float64Array(6);
 function locate(x,z){if(fine&&fine.locate(x,z,L)){L[0]=ids[L[0]];L[1]=ids[L[1]];L[2]=ids[L[2]];return true;}
  const fx=(x-tr.x0)/GRID,fz=(z-tr.z0)/GRID,i=Math.floor(fx),j=Math.floor(fz);if(i<0||j<0||i>LX-2||j>LZ-2)return false;
  const u=fx-i,v=fz-j,a=j*LX+i;L[0]=a;if(u>=v){L[1]=a+1;L[2]=a+LX+1;L[3]=1-u;L[4]=u-v;L[5]=v;}else{L[1]=a+LX+1;L[2]=a+LX;L[3]=1-v;L[4]=u;L[5]=v-u;}return true;}
 // Every point of the ground mesh within `reach` of (x,z): fn(point, distance squared).
 function around(x,z,reach,fn){const R2=reach*reach,i0=Math.max(0,Math.ceil((x-reach-tr.x0)/GRID)),i1=Math.min(LX-1,Math.floor((x+reach-tr.x0)/GRID)),j0=Math.max(0,Math.ceil((z-reach-tr.z0)/GRID)),j1=Math.min(LZ-1,Math.floor((z+reach-tr.z0)/GRID));
  for(let j=j0;j<=j1;j++){const dz=tr.z0+j*GRID-z;for(let i=i0;i<=i1;i++){const dx=tr.x0+i*GRID-x,d2=dx*dx+dz*dz;if(d2<=R2)fn(j*LX+i,d2);}}
  if(!fine||x<fine.x0-reach||z<fine.z0-reach||x>fine.x0+fine.end+reach||z>fine.z0+fine.end+reach)return;
  for(let j=Math.floor((z-reach-tr.z0)/GRID);j<=(z+reach-tr.z0)/GRID;j++)for(let i=Math.floor((x-reach-tr.x0)/GRID);i<=(x+reach-tr.x0)/GRID;i++){const l=spots.get(j*LX+i);if(l)for(const a of l){const dx=ex[a-N0]-x,dz=ez[a-N0]-z,d2=dx*dx+dz*dz;if(d2<=R2)fn(a,d2);}}}
 // surveyed: 1 where the ground is measured (fine-ground.js), 0 where there is only the 40 m terrain. mixed(far,near,w): between a rule for the one and for the other.
 const surveyed=fine?Float32Array.from({length:N1},(_,a)=>a<N0?-1:fine.weight(ex[a-N0],ez[a-N0])):null,wOf=a=>{if(!fine)return 0;if(surveyed[a]<0)surveyed[a]=fine.weight(xOf(a),zOf(a));return surveyed[a];},mixed=(a,b,w)=>a+(b-a)*w;
 const terraces=fine&&createTerraces((data.surveyed?.lines||[]).filter(l=>l.k==='terrace'),height),between=(x,z,a,d2)=>terraces?.any&&surveyed&&wOf(a)>0&&d2<144&&terraces.crossing(x,z,xOf(a),zOf(a))!==null; // a wall keeps a road's bank or cutting on its own side
 const ci=[],cw=[],cl=[]; // constraints: the ground under (x,z) must lie below a limit; three vertices and their weights
 function need(x,z,limit){if(!tr||!locate(x,z))return;const a=L[0],b=L[1],d=L[2],wa=L[3],wb=L[4],wc=L[5];
  if(wa*(vT(a)+delta[a])+wb*(vT(b)+delta[b])+wc*(vT(d)+delta[d])>limit+1e-4){ci.push(a,b,d);cw.push(wa,wb,wc);cl.push(limit);}}
 // Ground beside a road (2 October 2026). The 40 m terrain is too coarse for the streets: the road's own smoothed profile ran more than a metre above
 // the ground 5 m beyond the kerb along a quarter of all road metres, a bank and a ditch where the street really lies level with its gardens (the ditch
 // under the noise screens at the KIWI roundabout). Each grid vertex near a road is raised towards that road's level: CLEAR below it up to FILL_FLAT
 // beyond the kerb, then falling FILL_SLOPE per metre, so it meets the terrain again where a road really runs on a bank. Not by a bridge, nor at a lake.
 // delta starts with the raise; the lowering below still keeps the ground under every road surface.
 if(tr){const lakes=(data.areas||[]).filter(a=>a.type==='water'&&a.level!=null&&a.p?.length>2).map(a=>{const xs=a.p.map(v=>v[0]),zs=a.p.map(v=>v[1]);return {p:a.p,x0:Math.min(...xs)-FILL_LAKE,x1:Math.max(...xs)+FILL_LAKE,z0:Math.min(...zs)-FILL_LAKE,z1:Math.max(...zs)+FILL_LAKE};});
  const nearLake=(x,z)=>lakes.some(l=>x>l.x0&&x<l.x1&&z>l.z0&&z<l.z1&&(inPoly(l.p,x,z)||edgeDist(l.p,x,z)<FILL_LAKE));
  const raise=new Float32Array(N1),under=new Uint8Array(N1); // under: beneath or beside a bridge deck, where the valley stays as it is
  for(const r of R){if(!r.bridge||!r.pts)continue;for(const [x,z] of r.pts)around(x,z,r.hw+8,a=>{under[a]=1;});}
  // Where the ground is surveyed it already lies beside the road as it does: only the last step to the kerb is made up (FINE_FLAT, FINE_FILL), and a bank by the road keeps its slope.
  for(const r of R){if(r.bridge||!r.pts)continue;const reach=r.hw+FILL_FLAT+FILL_REACH;
   for(let k=0;k<r.pts.length;k+=2){const [x,z]=r.pts[k],y=r.y[k];around(x,z,reach,(a,d2)=>{const w=wOf(a),up=y-CLEAR-Math.max(0,Math.sqrt(d2)-r.hw-mixed(FILL_FLAT,FINE_FLAT,w))*mixed(FILL_SLOPE,FINE_FILL,w)-vT(a);if(up>raise[a]&&!(up>0&&between(x,z,a,d2)))raise[a]=up;});}}
  for(let a=0;a<N1;a++)if(raise[a]>0&&!under[a]&&!nearLake(xOf(a),zOf(a)))delta[a]=Math.min(raise[a],FILL_MAX);
  // Cuttings (12 November 2026). Where a road lies below the ground, only the vertices under it were lowered, so the next one out, 8 m on,
  // kept its full height: a cut face of up to 5 m in one mesh step, near vertical, beside the roads climbing from Lianvannet (Per Sivles veg,
  // the lane beside it, Vetle Vislies veg), and a ridge between two roads cut on both sides. Now the ground beside a road rises at most
  // CUT_SLOPE per metre beyond a CUT_FLAT shoulder: a cut slope, as a road is dug into a hillside. Not under or beside a bridge deck.
  // Surveyed ground may stand steeper: FINE_CUT per metre, from FINE_FLAT beyond the carriageway.
  const cut=new Float32Array(N1);
  for(const r of R){if(r.bridge||!r.pts)continue;const reach=r.hw+CUT_FLAT+CUT_REACH;
   for(let k=0;k<r.pts.length;k+=2){const [x,z]=r.pts[k],y=r.y[k];around(x,z,reach,(a,d2)=>{const w=wOf(a),over=vT(a)+delta[a]-(y+CUT_LIP+Math.max(0,Math.sqrt(d2)-r.hw-mixed(CUT_FLAT,FINE_FLAT,w))*mixed(CUT_SLOPE,FINE_CUT,w));if(over>cut[a]&&!between(x,z,a,d2))cut[a]=over;});}}
  for(let a=0;a<N1;a++)if(cut[a]>0&&!under[a])delta[a]-=cut[a];}
 // A carriageway quad between two sections is a little twisted on a steep bend; it is split along the diagonal that leaves the two halves closer to one plane (flip: the other diagonal).
 const nrm=new Float64Array(12);
 function tilt(k,ax,ay,az,bx,by,bz,cx,cy,cz){const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;nrm[k]=nx/l;nrm[k+1]=ny/l;nrm[k+2]=nz/l;}
 function asphalt(ri,x0,y0,z0,x1,y1,z1,x2,y2,z2,x3,y3,z3){
  tilt(0,x0,y0,z0,x1,y1,z1,x2,y2,z2);tilt(3,x0,y0,z0,x2,y2,z2,x3,y3,z3);tilt(6,x1,y1,z1,x2,y2,z2,x3,y3,z3);tilt(9,x1,y1,z1,x3,y3,z3,x0,y0,z0);
  const flip=nrm[0]*nrm[3]+nrm[1]*nrm[4]+nrm[2]*nrm[5]<nrm[6]*nrm[9]+nrm[7]*nrm[10]+nrm[8]*nrm[11];quad(stores.ribbon,0,ri,x0,y0,z0,x1,y1,z1,x2,y2,z2,x3,y3,z3,flip);return flip;}
 // A triangle of a patch: drawn, and the ground below its corners, middle and edge midpoints kept lower.
 function fan(ri,x0,y0,z0,x1,y1,z1,x2,y2,z2){
  const ux=x1-x0,uy=y1-y0,uz=z1-z0,vx=x2-x0,vy=y2-y0,vz=z2-z0,wall=Math.hypot(uy*vz-uz*vy,ux*vy-uy*vx)>.7*Math.abs(uz*vx-ux*vz); // steep (over 35 degrees): a step between two roads' levels at a tight corner, drawn a little lighter to make up for the side lighting
  tri(stores.patch,wall?4:0,ri,x0,y0,z0,x1,y1,z1,x2,y2,z2);
  need(x0,z0,y0-CLEAR);need(x1,z1,y1-CLEAR);need(x2,z2,y2-CLEAR);need((x0+x1+x2)/3,(z0+z1+z2)/3,(y0+y1+y2)/3-CLEAR);need((x0+x1)/2,(z0+z1)/2,(y0+y1)/2-CLEAR);need((x1+x2)/2,(z1+z2)/2,(y1+y2)/2-CLEAR);}
 // Mouth of a lane that ends on a roundabout ring (road-geometry.js gives such a node no patch): the lane's ribbon stops square at the ring's outer edge and tilts into the ring's plane over its last metres.
 // Rows of quads in the ring's plane carry the lane's width on to the circle, and on each side a curb return (an arc tangent to the lane's edge and to the ring's outer circle, radius as large as R_MAX allows,
 // but opening no more than the room beside the lane leaves for the splitter island, ISLAND_MIN between the kerb bands) flares the entry and the exit. Kerb bands follow every edge that lies outside the circle.
 const R_MAX=5,OPEN_MAX=2.6,ISLAND_MIN=2.4,REACH=11;
 function laneAt(c,s){const n=c.s.length;let q=s<0?0:s>c.len?c.len:s,lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c.s[m]<=q)lo=m;else hi=m;}
  const dx=c.x[hi]-c.x[lo],dz=c.z[hi]-c.z[lo],l=Math.hypot(dx,dz)||1,f=Math.max(0,Math.min(1,(q-c.s[lo])/((c.s[hi]-c.s[lo])||1)));return [c.x[lo]+dx*f+dx/l*(s-q),c.z[lo]+dz*f+dz/l*(s-q),dx/l,dz/l];}
 function mouth(pt,a){
  const g=pt.round,c=a.chain,plane=g.plane;if(!c||!plane)return;
  const sN=c.s[a.ci],sg=a.sign,Ro=g.R+g.hw,hw=a.w,ri=a.ri,tc=Math.max(.3,a.t),rb=geo.ribbons.find(r=>r.arm0===a||r.arm1===a),Lw=rb?warpLen(rb):1;
  const P=u=>{const q=laneAt(c,sN+sg*u);return {x:q[0],z:q[1],dx:q[2]*sg,dz:q[3]*sg};}; // the lane's centre line u metres from the node, and its direction away from the node
  const mm=plane(pt.x+a.d[0]*a.t,pt.z+a.d[1]*a.t)-a.mouthY,avail=(sg>0?c.len-sN:sN)-.5;
  // The level at a point: the ring's plane from the cut inwards, from there out the lane's own level, eased into the plane by the same blend as the ribbon's tilt (so it meets the ribbon's edge exactly).
  const lev=(x,z,u)=>{if(u<=tc)return plane(x,z);const p=P(u);return c.at(sN+sg*u)+ease((u-(a.t-.03))/Lw)*(plane(x,z)-plane(p.x,p.z)+mm);};
  const uOf=(x,z)=>Math.max(0,(x-pt.x)*a.d[0]+(z-pt.z)*a.d[1]);
  const pv=(x,z,u=uOf(x,z))=>[x,lev(x,z,u),z];
  const qf=(p0,p1,p2,p3)=>{fan(ri,...p0,...p1,...p2);fan(ri,...p0,...p2,...p3);};
  // Room at the ring on each side (0 left, 1 right of the lane as it leaves the node): the gap to the nearest other lane, less the narrowest island, shared between the two.
  const axis=[pt.x+a.d[0]*tc,pt.z+a.d[1]*tc],room=[Infinity,Infinity];
  for(const q of geo.patches){if(q.round!==g)continue;for(const b of q.arms){if(b===a||!b.mouth)continue;const tb=Math.max(.3,b.t),bx=q.x+b.d[0]*tb,bz=q.z+b.d[1]*tb,
    arc=Ro*Math.abs(Math.atan2((axis[0]-g.cx)*(bz-g.cz)-(axis[1]-g.cz)*(bx-g.cx),(axis[0]-g.cx)*(bx-g.cx)+(axis[1]-g.cz)*(bz-g.cz)));
    if(arc>Ro*1.1)continue;const side=(bx-axis[0])*-a.d[1]+(bz-axis[1])*a.d[0]>0?0:1;room[side]=Math.min(room[side],arc-hw-b.w);}}
  const open=room.map(r=>Math.max(0,Math.min(OPEN_MAX,(r-ISLAND_MIN)/2)));
  // Rows across the lane's width from just before the cut to the ring: until both edges and the middle lie inside the ring's asphalt.
  const us=[tc+.5,tc];for(let u=tc;u>0;){u=Math.max(0,u-.4);us.push(u);const p=P(u);if([-hw,0,hw].every(o=>Math.hypot(p.x-p.dz*o-g.cx,p.z+p.dx*o-g.cz)<=Ro-.25))break;}
  const rows=us.map(u=>({u,p:P(u)})),V=(r,o)=>pv(r.p.x-r.p.dz*o,r.p.z+r.p.dx*o,r.u);
  for(let j=0;j+1<rows.length;j++)qf(V(rows[j],hw),V(rows[j],-hw),V(rows[j+1],-hw),V(rows[j+1],hw));
  // Kerb band along a polyline of asphalt-edge points [x,y,z] with outward normals [nx,nz]; only the stretches outside the circle.
  const kerb=(pts,nrm)=>{let run=[];const flush=()=>{if(run.length>1)edges.push(run);run=[];};
   for(let k=0;k+1<pts.length;k++){const q0=pts[k],q1=pts[k+1];if(Math.hypot(q0[0]-g.cx,q0[2]-g.cz)<Ro+.05||Math.hypot(q1[0]-g.cx,q1[2]-g.cz)<Ro+.05){flush();continue;}
    // The band's inner edge (0.3 m under the asphalt) and outer edge take the level of the surface at their own places, 9 cm down: on a tilted ring a level band would rise above the asphalt.
    const at=(q,n,o)=>{const x=q[0]+n[0]*o,z=q[2]+n[1]*o;return [x,pv(x,z)[1]-KERB_DROP,z];},i0=at(q0,nrm[k],-.3),i1=at(q1,nrm[k+1],-.3),o0=at(q0,nrm[k],KERB),o1=at(q1,nrm[k+1],KERB);
    quad(stores.patch,1,ri,...i0,...o0,...o1,...i1);need(o0[0],o0[2],o0[1]+KERB_DROP-CLEAR);
    if(!run.length)run.push({x:o0[0],z:o0[2],y:o0[1],nx:nrm[k][0],nz:nrm[k][1]});run.push({x:o1[0],z:o1[2],y:o1[1],nx:nrm[k+1][0],nz:nrm[k+1][1]});}
   flush();};
  for(const [side,sgn] of [[0,1],[1,-1]]){
   // The lane's own edge carried on past the cut to the circle: kerb where it lies outside.
   const edge=rows.map(r=>V(r,sgn*hw)),en=rows.map(r=>[-r.p.dz*sgn,r.p.dx*sgn]);kerb(edge,en);
   // Curb return: the largest radius whose arc starts on the lane's edge within REACH m of the cut and opens no more than the room allows.
   if(open[side]<.35)continue;
   for(const r of [R_MAX,4,3,2.2,1.5]){
    let uS=tc+4,fit=null;
    for(let it=0;it<4&&uS>tc&&uS<tc+REACH+4;it++){const p=P(uS),ex=p.x-p.dz*sgn*hw,ez=p.z+p.dx*sgn*hw,wx=-p.dx,wz=-p.dz,nx=-p.dz*sgn,nz=p.dx*sgn,Ax=ex+nx*r-g.cx,Az=ez+nz*r-g.cz,b=Ax*wx+Az*wz,disc=b*b-(Ax*Ax+Az*Az-(Ro+r)*(Ro+r));
     if(disc<0){fit=null;break;}const v=-b-Math.sqrt(disc);uS-=v;fit={p,ex,ez,wx,wz,nx,nz,v};if(Math.abs(v)<.02)break;}
    if(!fit||uS<=tc+.3||uS>tc+REACH||uS>avail)continue;
    // Tangent point on the edge at station uS, arc centre Q (on the outward side), tangent point T on the circle.
    const p=P(uS),tx=p.x-p.dz*sgn*hw,tz=p.z+p.dx*sgn*hw,qx=tx+-p.dz*sgn*r,qz=tz+p.dx*sgn*r,k=Ro/(Ro+r),Tx=g.cx+(qx-g.cx)*k,Tz=g.cz+(qz-g.cz)*k;
    if(Math.hypot(Tx-tx,Tz-tz)<.2)continue;
    // How far the curb return opens the mouth: T's distance from the lane's edge line.
    const grow=Math.abs((Tx-tx)*-p.dz*sgn+(Tz-tz)*p.dx*sgn);if(grow>open[side]+.05)continue;
    // The corner where the edge line meets the circle: the fan's apex.
    const Ex=tx,Ez=tz,wx=-p.dx,wz=-p.dz,Bx=Ex-g.cx,Bz=Ez-g.cz,bb=Bx*wx+Bz*wz,dd=bb*bb-(Bx*Bx+Bz*Bz-Ro*Ro);if(dd<0)continue;const vc=-bb-Math.sqrt(dd),Xc=[Ex+wx*vc,Ez+wz*vc];
    let a0=Math.atan2(tz-qz,tx-qx),a1=Math.atan2(Tz-qz,Tx-qx),sw=a1-a0;while(sw>Math.PI)sw-=2*Math.PI;while(sw<-Math.PI)sw+=2*Math.PI;
    const n=Math.max(3,Math.ceil(Math.abs(sw)*r/.5)),arc=[],an=[];for(let j=0;j<=n;j++){const ang=a0+sw*j/n,x=qx+r*Math.cos(ang),z=qz+r*Math.sin(ang);arc.push(pv(x,z));an.push([-Math.cos(ang),-Math.sin(ang)]);} // outward = towards the arc's centre
    const apex=pv(Xc[0],Xc[1]);for(let j=0;j+1<arc.length;j++)fan(ri,...apex,...arc[j],...arc[j+1]);
    kerb(arc,an);break;}}
 }
 // Stretch of a chain between stations s0 and s1: its dense samples, thinned wherever a straight chord keeps within 2 cm sideways and 1.2 cm in level.
 function stations(c,rb){
  const S=[],I=[],X=[],Z=[],Y=[],at=s=>{let i=rb.i0;while(i<rb.i1-1&&c.s[i+1]<=s)i++;const f=Math.max(0,Math.min(1,(s-c.s[i])/((c.s[i+1]-c.s[i])||1)));S.push(s);I.push(i);X.push(c.x[i]+(c.x[i+1]-c.x[i])*f);Z.push(c.z[i]+(c.z[i+1]-c.z[i])*f);Y.push(c.at(s));};
  at(rb.s0);for(let i=rb.i0;i<=rb.i1;i++)if(c.s[i]>rb.s0+.05&&c.s[i]<rb.s1-.05){S.push(c.s[i]);I.push(i);X.push(c.x[i]);Z.push(c.z[i]);Y.push(c.at(c.s[i]));}at(rb.s1);
  const out=[0],n=S.length,L=warpLen(rb),zones=[];let a=0;if(warped(rb.arm0))zones.push([rb.s0,rb.s0+L]);if(warped(rb.arm1))zones.push([rb.s1-L,rb.s1]); // a tilting end keeps its dense stations
  while(a<n-1){let b=a+1;for(let e=Math.min(n-1,a+5);e>a+1;e--){if(S[e]-S[a]>8||zones.some(z=>S[e]>z[0]&&S[a]<z[1]))continue;let ok=true;const dx=X[e]-X[a],dz=Z[e]-Z[a],l=Math.hypot(dx,dz)||1,ds=S[e]-S[a]||1;
    for(let k=a+1;k<e&&ok;k++)if(Math.abs((X[k]-X[a])*dz-(Z[k]-Z[a])*dx)/l>.02||Math.abs(Y[k]-(Y[a]+(Y[e]-Y[a])*(S[k]-S[a])/ds))>.012)ok=false;
    if(ok){b=e;break;}}
   out.push(b);a=b;}
  const r={I:out.map(k=>I[k]),S:out.map(k=>S[k]),X:out.map(k=>X[k]),Z:out.map(k=>Z[k]),Y:out.map(k=>Y[k])},last=r.X.length-1;
  // Where a ribbon meets a patch its end section is the patch mouth exactly (square to the arm, 3 cm inside), so nothing can open between them.
  if(rb.arm0){const a=rb.arm0;r.X[0]=a.node.x+a.d[0]*(a.t-.03);r.Z[0]=a.node.z+a.d[1]*(a.t-.03);}
  if(rb.arm1){const a=rb.arm1;r.X[last]=a.node.x+a.d[0]*(a.t-.03);r.Z[last]=a.node.z+a.d[1]*(a.t-.03);}
  return r;
 }
 // Left/right cross-section directions at each station: mitre joins, so consecutive strips share their corners and leave no wedge.
 function sections(st,rb){
  const n=st.X.length,dx=[],dz=[],NX=[],NZ=[],MF=[];for(let k=0;k+1<n;k++){const ex=st.X[k+1]-st.X[k],ez=st.Z[k+1]-st.Z[k],l=Math.hypot(ex,ez)||1;dx.push(ex/l);dz.push(ez/l);}
  const loop=rb.c.closed&&!rb.arm0&&!rb.arm1&&rb.i0===0&&rb.i1===rb.c.x.length-1; // a roundabout ring is one closed ribbon: its ends meet with one cross-section
  for(let k=0;k<n;k++){const a=loop&&k===0?n-2:Math.max(0,k-1),b=loop&&k===n-1?0:Math.min(n-2,k);let tx=dx[a]+dx[b],tz=dz[a]+dz[b];const tl=Math.hypot(tx,tz);if(tl<1e-6){tx=dx[b];tz=dz[b];}else{tx/=tl;tz/=tl;}NX.push(-tz);NZ.push(tx);MF.push(Math.min(2,1/Math.max(.5,tx*dx[b]+tz*dz[b])));}
  if(rb.arm0){NX[0]=-rb.arm0.d[1];NZ[0]=rb.arm0.d[0];MF[0]=1;}
  if(rb.arm1){NX[n-1]=rb.arm1.d[1];NZ[n-1]=-rb.arm1.d[0];MF[n-1]=1;}
  return {NX,NZ,MF};
 }
 const ribs=[];
 for(const rb of geo.ribbons){const c=rb.c,st=stations(c,rb),sc=sections(st,rb),hw=rb.hw,n=st.X.length,ka=hw+KERB,bridge=c.bridge,wp=[],wm=[];for(let k=0;k<n;k++){edgeWarp(rb,st.S[k]);wp.push(ew[0]);wm.push(ew[1]);}
  // A roundabout ring lies in its plane (level along the centre line, tilted across like the plane), so its quads are flat.
  if(c.plane)for(let k=0;k<n;k++){const f=sc.MF[k],X=st.X[k],Z=st.Z[k],y=c.plane(X,Z);st.Y[k]=y;wp[k]+=c.plane(X+sc.NX[k]*f*hw,Z+sc.NZ[k]*f*hw)-y;wm[k]+=c.plane(X-sc.NX[k]*f*hw,Z-sc.NZ[k]*f*hw)-y;}
  ribs.push({st,sc,hw,bridge,wp,wm,roads:c.ri,plane:c.plane});
  for(let k=0;k+1<n;k++){const ri=c.ri[Math.min(st.I[k]+1,c.ri.length-1)],ax=st.X[k],az=st.Z[k],ay=st.Y[k],bx=st.X[k+1],bz=st.Z[k+1],by=st.Y[k+1],fa=sc.MF[k],fb=sc.MF[k+1],anx=sc.NX[k]*fa,anz=sc.NZ[k]*fa,bnx=sc.NX[k+1]*fb,bnz=sc.NZ[k+1]*fb,d=KERB_DROP,pa=wp[k],ma=wm[k],pb=wp[k+1],mb=wm[k+1];
   const k0x=ax+anx*ka,k0z=az+anz*ka,k1x=ax-anx*ka,k1z=az-anz*ka,k2x=bx-bnx*ka,k2z=bz-bnz*ka,k3x=bx+bnx*ka,k3z=bz+bnz*ka,pl=c.plane; // the kerb band of a ring lies in the ring's plane, 9 cm down
   // Where the ribbon tilts (pa differs from ma) the kerb band under it continues the same tilt out to its edges, so it stays 9 cm under the asphalt on both sides.
   const rk=ka/hw,ca=(pa+ma)/2,da=(pa-ma)/2*rk,cb=(pb+mb)/2,db=(pb-mb)/2*rk;
   const fl=asphalt(ri,ax+anx*hw,ay+pa,az+anz*hw,ax-anx*hw,ay+ma,az-anz*hw,bx-bnx*hw,by+mb,bz-bnz*hw,bx+bnx*hw,by+pb,bz+bnz*hw);
   // the kerb band under it is split on the same diagonal, or its twisted halves could rise above the asphalt
   quad(stores.ribbon,1,ri,k0x,pl?pl(k0x,k0z)-d:ay-d+ca+da,k0z,k1x,pl?pl(k1x,k1z)-d:ay-d+ca-da,k1z,k2x,pl?pl(k2x,k2z)-d:by-d+cb-db,k2z,k3x,pl?pl(k3x,k3z)-d:by-d+cb+db,k3z,fl);
   if(!bridge&&tr){const len=Math.hypot(bx-ax,bz-az),m=Math.max(1,Math.ceil(len/2));
    for(let q=0;q<=m;q++){const t=q/m,y=ay+(by-ay)*t-CLEAR,cx=ax+(bx-ax)*t,cz=az+(bz-az)*t,nx=anx+(bnx-anx)*t,nz=anz+(bnz-anz)*t,u=pa+(pb-pa)*t,v=ma+(mb-ma)*t;
     if(pl){for(const [ox,oz] of [[0,0],[nx*ka,nz*ka],[-nx*ka,-nz*ka]])need(cx+ox,cz+oz,pl(cx+ox,cz+oz)-CLEAR);}else{need(cx,cz,y+(u+v)/2);need(cx+nx*ka,cz+nz*ka,y+u);need(cx-nx*ka,cz-nz*ka,y+v);}}}}}
 // Junction patches: a fan from the node over the outline, heights blended from the node level to each arm's mouth level; kerb bands along the curb returns.
 const edges=[]; // outer kerb edges of the patches: points, outward normals and heights
 const planes=clusterPlanes(geo.patches.filter(p=>!p.round));
 for(const pt of geo.patches){if(pt.round){for(const a of pt.arms)if(a.mouth)mouth(pt,a);continue;}const P=pt.level,plane=planes.get(pt),ri=pt.arms.reduce((best,a)=>R[a.ri].hw>R[best.ri].hw?a:best,pt.arms[0]).ri,X=pt.x,Z=pt.z;
  for(const m of pt.mouths){const a=m.arm;fan(ri,X,P,Z,m.R[0],a.mouthY+a.wR,m.R[1],m.L[0],a.mouthY+a.wL,m.L[1]);}
  // Each arm's own strip from the node to its mouth, under the fan (6 cm at the mouth, 45 cm at the node, where the fans around may dip): it only shows where an acute corner leaves the fan short.
  for(const a of pt.arms){if(a.t<.2)continue;const w=a.w,px=-a.d[1]*w,pz=a.d[0]*w,ex=X+a.d[0]*a.t,ez=Z+a.d[1]*a.t,d=.06,e=.45;quad(stores.patch,0,a.ri,X-px,P-e,Z-pz,X+px,P-e,Z+pz,ex+px,a.mouthY+a.wL-d,ez+pz,ex-px,a.mouthY+a.wR-d,ez-pz);}
  for(const ch of pt.chains){const q=ch.pts,n=q.length,cum=[0];for(let k=1;k<n;k++)cum.push(cum[k-1]+Math.hypot(q[k][0]-q[k-1][0],q[k][1]-q[k-1][1]));
   const yA=ch.A.mouthY+ch.A.wL-plane(q[0][0],q[0][1]),yB=ch.B.mouthY+ch.B.wR-plane(q[n-1][0],q[n-1][1]),h=cum.map((d,k)=>{const u=cum[n-1]>.01?d/cum[n-1]:0;return plane(q[k][0],q[k][1])+yA*(1-u)+yB*u;}),nr=q.map((p,k)=>{if(k===0)return ch.nA;if(k===n-1)return ch.nB;
    const e0x=q[k][0]-q[k-1][0],e0z=q[k][1]-q[k-1][1],e1x=q[k+1][0]-q[k][0],e1z=q[k+1][1]-q[k][1],l0=Math.hypot(e0x,e0z)||1,l1=Math.hypot(e1x,e1z)||1,ax=e0z/l0,az=-e0x/l0,bx=e1z/l1,bz=-e1x/l1;let mx=ax+bx,mz=az+bz;const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const f=Math.min(2,1/Math.max(.5,mx*ax+mz*az));return [mx*f,mz*f];});
   const eg=[];
   for(let k=0;k<n;k++){const l=Math.hypot(nr[k][0],nr[k][1])||1;eg.push({x:q[k][0]+nr[k][0]*KERB,z:q[k][1]+nr[k][1]*KERB,y:h[k]-KERB_DROP,nx:nr[k][0]/l,nz:nr[k][1]/l});}
   // (an outline folded back on itself, between two nodes a metre apart, has no kerb: it lay as a white splinter in the asphalt)
   for(let k=0;k+1<n;k++){fan(ri,X,P,Z,q[k][0],h[k],q[k][1],q[k+1][0],h[k+1],q[k+1][1]);
    if(nr[k][0]*nr[k+1][0]+nr[k][1]*nr[k+1][1]>-.3)quad(stores.patch,1,ri,q[k][0]-nr[k][0]*.3,h[k]-KERB_DROP,q[k][1]-nr[k][1]*.3,eg[k].x,eg[k].y,eg[k].z,eg[k+1].x,eg[k+1].y,eg[k+1].z,q[k+1][0]-nr[k+1][0]*.3,h[k+1]-KERB_DROP,q[k+1][1]-nr[k+1][1]*.3);
    // the ground stays below the kerb all along it, not only at its corners: where a road widens they are up to 8 m apart
    for(let j=0,m=Math.max(1,Math.ceil(Math.hypot(eg[k+1].x-eg[k].x,eg[k+1].z-eg[k].z)));j<=m;j++){const f=j/m,y=h[k]+(h[k+1]-h[k])*f-CLEAR,x=eg[k].x+(eg[k+1].x-eg[k].x)*f,z=eg[k].z+(eg[k+1].z-eg[k].z)*f;need(x,z,y);const ix=q[k][0]+(q[k+1][0]-q[k][0])*f,iz=q[k][1]+(q[k+1][1]-q[k][1])*f;need(ix,iz,y);need(X+(ix-X)*.6,Z+(iz-Z)*.6,P+(y+CLEAR-P)*.6-CLEAR);}}
   eg.ri=ri;if(!R[ch.A.ri].bridge&&!R[ch.B.ri].bridge)edges.push(eg);}}
 // Lay-bys: a strip of asphalt from the carriageway's edge out to a kerb of its own, level across with the road.
 for(const b of geo.bays||[]){const L=b.line.map((q,k,l)=>{const a=l[Math.max(0,k-1)],c=l[Math.min(l.length-1,k+1)],e=b.hw+q.o,p=o=>[q.x+q.nx*o,q.z+q.nz*o],E=p(e),A=[a.x+a.nx*(b.hw+a.o),a.z+a.nz*(b.hw+a.o)],C=[c.x+c.nx*(b.hw+c.o),c.z+c.nz*(b.hw+c.o)],len=Math.hypot(C[0]-A[0],C[1]-A[1])||1;
   let nx=-(C[1]-A[1])/len,nz=(C[0]-A[0])/len;if(nx*q.nx+nz*q.nz<0){nx=-nx;nz=-nz;}return {y:q.y,I:p(b.hw-.05),E,nx,nz,K:[E[0]+nx*KERB,E[1]+nz*KERB],J:[E[0]-nx*.3,E[1]-nz*.3]};}),run=[];
  for(let k=0;k<L.length;k++){const a=L[k],c=L[k+1];run.push({x:a.K[0],z:a.K[1],y:a.y-KERB_DROP,nx:a.nx,nz:a.nz});for(const q of [a.I,a.E,a.K,[(a.I[0]+a.E[0])/2,(a.I[1]+a.E[1])/2]])need(q[0],q[1],a.y-CLEAR);if(!c)continue;
   quad(stores.patch,0,b.ri,a.I[0],a.y,a.I[1],a.E[0],a.y,a.E[1],c.E[0],c.y,c.E[1],c.I[0],c.y,c.I[1]);
   quad(stores.patch,1,b.ri,a.J[0],a.y-KERB_DROP,a.J[1],a.K[0],a.y-KERB_DROP,a.K[1],c.K[0],c.y-KERB_DROP,c.K[1],c.J[0],c.y-KERB_DROP,c.J[1]);}
  run.ri=b.ri;edges.push(run);}
 // Roundabout islands: a grass disc inside each ring, level with the ring's inner kerb; the ring's centre and size also keep verges off the island.
 const rings=[];
 for(const r of R){if(!r.ring)continue;const pts=r.pts,n=pts.length-1;let cx=0,cz=0;for(let i=0;i<n;i++){cx+=pts[i][0];cz+=pts[i][1];}cx/=n;cz/=n;
  const plane=geo.rings.find(g=>g.ri===r.ri)?.plane; // the island's rim lies in the ring's plane, as the ring's inner kerb does
  const ex=[],ey=[],ez=[];for(let i=0;i<=n;i++){const a=pts[(i+n-1)%n],b=pts[(i+1)%n],p=pts[i%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;let nx=-dz/l,nz=dx/l;if(nx*(cx-p[0])+nz*(cz-p[1])<0){nx=-nx;nz=-nz;}const X=p[0]+nx*(r.hw+KERB),Z=p[1]+nz*(r.hw+KERB);ex.push(X);ey.push((plane?plane(X,Z):r.y[i%n])-KERB_DROP);ez.push(Z);}
  const yc=ey.reduce((a,v)=>a+v,0)/ey.length;
  for(let i=0;i<n;i++){tri(stores.patch,2,r.ri,cx,yc,cz,ex[i],ey[i],ez[i],ex[i+1],ey[i+1],ez[i+1]);need(ex[i],ez[i],ey[i]-CLEAR);need((cx+ex[i]+ex[i+1])/3,(cz+ez[i]+ez[i+1])/3,(yc+ey[i]+ey[i+1])/3-CLEAR);need((cx+ex[i])/2,(cz+ez[i])/2,(yc+ey[i])/2-CLEAR);}
  rings.push({cx,cz,radius:Math.max(...ex.map((x,i)=>Math.hypot(x-cx,ez[i]-cz)))});}
 const inner=(x,z,nx,nz)=>{for(const g of rings){const dx=x-g.cx,dz=z-g.cz,r=g.radius+4;if(dx*dx+dz*dz<r*r&&-dx*nx-dz*nz>0)return true;}
  for(const t of turning){const dx=x-t.cx,dz=z-t.cz,r=t.rad+KERB+.2;if(dx*dx+dz*dz<r*r)return true;}return false;}; // a turning circle's disc covers this edge
 // Junction wedges: beside an arm, within WEDGE m of its node and 5 m of its kerb, wherever the point lies between this arm and its neighbour (arms 8 to 100 degrees apart),
 // the ground stays just below that arm's level. Otherwise a hillside between two roads rises over both and hides the side road from the one you drive on.
 const armLevel=(pt,a,s)=>s<a.t?pt.level+(a.mouthY-pt.level)*s/a.t:a.chain?a.chain.at(a.chain.s[a.ci]+a.sign*s):a.mouthY;
 if(tr)for(const pt of geo.patches){const arms=pt.arms,m=arms.length,ang=arms.map(a=>Math.atan2(a.d[1],a.d[0]));
  for(let i=0;i<m;i++){const A=arms[i],B=arms[(i+1)%m];let th=ang[(i+1)%m]-ang[i];if(th<=1e-6)th+=Math.PI*2;if(th<.14||th>1.75)continue;
   for(const [arm,other,side] of [[A,B,1],[B,A,-1]]){if(R[arm.ri].bridge)continue; // under a deck the valley stays
    const nx=-arm.d[1]*side,nz=arm.d[0]*side;
    // no further than the arm's road goes: past the end of a short stub the ground is no longer beside it (a 4 m stub of Anders Wigens veg dug a 3 m pit by the KIWI roundabout)
    const reach=arm.chain?Math.min(WEDGE,(arm.sign>0?arm.chain.len-arm.chain.s[arm.ci]:arm.chain.s[arm.ci])+2):WEDGE;
    for(let s=0;s<=reach;s+=4){const y=armLevel(pt,arm,s)-CLEAR;for(const e of CUT_AT){const o=arm.w+KERB+e,x=pt.x+arm.d[0]*s+nx*o,z=pt.z+arm.d[1]*s+nz*o,dx=x-pt.x,dz=z-pt.z;
     const vl=Math.hypot(dx,dz)*.02;if(A.d[0]*dz-A.d[1]*dx<vl||dx*B.d[1]-dz*B.d[0]<vl)continue; // not between the two arms
     const along=dx*other.d[0]+dz*other.d[1];if(along>-1&&Math.abs(dx*other.d[1]-dz*other.d[0])<other.w+KERB+.2)continue; // on the other arm's kerb band
     need(x,z,y);}}}}}
 // Turning circles (12 November 2026). street-details.js draws each as a disc in the plane of its roads; the plane is fitted here, through
 // the road end, to the drawn road surfaces within the circle, and the ground under the disc and its kerb is kept below it as under a road
 // (on a slope the hillside rose through the disc between its vertices, by Lianvannet). Verges stop at its kerb, as at a roundabout's island.
 const turning=[];
 for(const c of data?.street?.turning_circles||[]){const [px,pz]=c.p,rad=c.rad,y0=heightAt(px,pz);if(y0===null)continue;let sxx=0,szz=0,sxz=0,sxh=0,szh=0,n=0;
  for(let r=1;r<=rad+1;r+=.5)for(let i=0;i<48;i++){const a=i/48*Math.PI*2,dx=Math.cos(a)*r,dz=Math.sin(a)*r,h=heightAt(px+dx,pz+dz);if(h===null)continue;
   sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;sxh+=dx*(h-y0);szh+=dz*(h-y0);n++;}
  const det=sxx*szz-sxz*sxz,fit=n>=12&&det>1e-6,B=fit?(sxh*szz-szh*sxz)/det:0,C=fit?(szh*sxx-sxh*sxz)/det:0;
  turning.push({o:c.o,cx:px,cz:pz,rad,y0,B,C});
  const close=fine&&fine.weight(px,pz)>0?2:1;for(let r=0;r<=rad+KERB+.6;r+=1.2/close)for(let i=0;i<(r?32*close:1);i++){const a=i/32/close*Math.PI*2,x=px+Math.cos(a)*r,z=pz+Math.sin(a)*r;need(x,z,y0+B*(x-px)+C*(z-pz)-CLEAR);}}
 // The fine mesh has points between the places checked above: each of its triangles near a road is held below the road at its corners, the middles of its sides and its own middle.
 if(fine)for(const c of new Set(spots.keys())){const i=c%LX-Math.round((fine.x0-tr.x0)/GRID),j=Math.floor(c/LX)-Math.round((fine.z0-tr.z0)/GRID);if(i<0||j<0||i>=fine.n||j>=fine.n)continue;
  const gi=Math.floor((fine.x0+8*i)/8)-(grid||(buildGrid(),grid)).GX,gj=Math.floor((fine.z0+8*j)/8)-grid.GZ;if(gi<0||gj<0||gi>=grid.GW||gj>=grid.GH||grid.first[gj*grid.GW+gi]<0||R[grid.first[gj*grid.GW+gi]].bridge)continue;
  fine.cell(i,j,(a,b,d)=>{const X=fine.px,Z=fine.pz;for(const [x,z] of [[X[a],Z[a]],[(X[a]+X[b])/2,(Z[a]+Z[b])/2],[(X[b]+X[d])/2,(Z[b]+Z[d])/2],[(X[a]+X[d])/2,(Z[a]+Z[d])/2],[(X[a]+X[b]+X[d])/3,(Z[a]+Z[b]+Z[d])/3]]){const y=heightAt(x,z);if(y!==null)need(x,z,y-CLEAR);}});}
 // And the other way round: the ground lies below every corner of the drawn roads and kerbs, and below their sides every metre and a half.
 if(fine){if(!grid)buildGrid();const X0=fine.x0,Z0=fine.z0,X1=X0+fine.end,Z1=Z0+fine.end;
  const under=(x,z,y)=>{if(!locate(x,z)||L[3]*(vT(L[0])+delta[L[0]])+L[4]*(vT(L[1])+delta[L[1]])+L[5]*(vT(L[2])+delta[L[2]])<=y-CLEAR)return;need(x,z,Math.max(y,heightAt(x,z)??y)-CLEAR);};
  for(let t=0;t<TN;t+=9){if(T9[t]<X0||T9[t]>X1||T9[t+2]<Z0||T9[t+2]>Z1||R[TR[t/9]]?.bridge)continue;
   for(let k=0;k<3;k++){const a=t+3*k,b=t+3*((k+1)%3),n=Math.max(1,Math.ceil(Math.hypot(T9[b]-T9[a],T9[b+2]-T9[a+2])/1.5));for(let i=0;i<n;i++){const f=i/n;under(T9[a]+(T9[b]-T9[a])*f,T9[a+2]+(T9[b+2]-T9[a+2])*f,T9[a+1]+(T9[b+1]-T9[a+1])*f);}}}}
 // Lower the ground grid: every violated constraint pulls its three vertices down by its excess (one pass is enough, lowering never undoes an earlier constraint).
 if(tr)for(let k=0;k<cl.length;k++){const a=ci[3*k],b=ci[3*k+1],d=ci[3*k+2],wa=cw[3*k],wb=cw[3*k+1],wc=cw[3*k+2],e=wa*(tv[a]+delta[a])+wb*(tv[b]+delta[b])+wc*(tv[d]+delta[d])-cl[k];
  if(e>0){const s=wa*wa+wb*wb+wc*wc;delta[a]-=e*wa/s;delta[b]-=e*wb/s;delta[d]-=e*wc/s;}}
 // Terrace walls (terraces.js): a road close above or below one gives its height there; then the ground behind the wall goes down to its foot.
 const whole=terraces?.any?delta.slice():delta; // the ground before the hollows behind the walls: what lowerAt goes by
 if(terraces?.any){for(const w of terraces.walls){for(const p of w.pts){for(let t=.5;t<=2.6;t+=.3){const y=heightAt(p.x+p.nx*t,p.z+p.nz*t);if(y!==null){if(Math.abs(y-p.top)<2.5)p.top=y-.03;break;}}
    for(let t=.4;t<=1.6;t+=.3){const y=heightAt(p.x-p.nx*t,p.z-p.nz*t);if(y!==null){if(Math.abs(y-p.foot)<2)p.foot=y-CLEAR;break;}}if(heightAt(p.x,p.z)!==null)p.foot=p.top;}} // no wall stands on a road
  // At its ends a wall comes down to its least height, so that it runs out into the slope.
  for(const w of terraces.walls)for(const p of [w.pts[0],w.pts[w.pts.length-1]])p.top=Math.min(p.top,p.foot+terraces.LEAST+.03);
  const bound=new Set();for(const w of terraces.walls)for(const p of w.pts)around(p.x,p.z,4,a=>bound.add(a));
  for(const a of bound){const low=terraces.hollow(xOf(a),zOf(a));if(low!==null)delta[a]=Math.min(delta[a],low-.05-vT(a));}}
 // Ground height as the mesh draws it (triangles of the 8 m grid), and as a smooth field: terrain plus the bilinear lowering.
 function meshAt(x,z){if(!tr||!locate(x,z))return height(x,z);const a=L[0],b=L[1],d=L[2];return L[3]*(vT(a)+delta[a])+L[4]*(vT(b)+delta[b])+L[5]*(vT(d)+delta[d]);}
 function lowerAt(x,z){if(!tr)return 0;if(fine&&fine.inside(x,z)){locate(x,z);return L[3]*whole[L[0]]+L[4]*whole[L[1]]+L[5]*whole[L[2]];}
  const fx=(x-tr.x0)/GRID,fz=(z-tr.z0)/GRID,i=Math.floor(fx),j=Math.floor(fz);if(i<0||j<0||i>LX-2||j>LZ-2)return 0;const u=fx-i,v=fz-j,a=j*LX+i;
  return (whole[a]*(1-u)+whole[a+1]*u)*(1-v)+(whole[a+LX]*(1-u)+whole[a+LX+1]*u)*v;}
 // The ground's triangles in cell (i,j) of the 8 m grid where they are finer than the grid's own two: fn(a,b,c), corners [x,z,height,number in the fine mesh]. False where they are not.
 const fi=fine?Math.round((fine.x0-tr.x0)/GRID):0,fj=fine?Math.round((fine.z0-tr.z0)/GRID):0;
 function fineCell(i,j,fn){if(!fine||i<fi||j<fj||i>=fi+fine.n||j>=fj+fine.n||fine.plain(i-fi,j-fj))return false;const P=k=>{const a=ids[k];return [fine.px[k],fine.pz[k],vT(a)+delta[a],k];};fine.cell(i-fi,j-fj,(a,b,c)=>fn(P(a),P(b),P(c)));return true;}
if(tr)buildGrid();
 const onRoad=(x,z,y)=>{const i=Math.floor(x/8)-grid.GX,j=Math.floor(z/8)-grid.GZ;if(i<0||i>=grid.GW||j<0||j>=grid.GH)return false;const c=j*grid.GW+i,f=grid.first[c];if(f<0||!grid.multi[c]&&own[f]===1)return false;
  const top=heightAt(x,z);return top!==null&&top<y+2;}; // a road surface well above the verge is a bridge deck over it: no hit
 // Verges: from each kerb edge outward until a batter of SLOPE meets the ground; none where the ground is within 10 cm of the kerb top, and none over another road.
 const own=new Uint8Array(R.length); // the roads whose surface the edges being verged belong to (none for a patch outline)
 // Between two roads that run side by side at about the same level (the two lanes at a roundabout with the splitter island between them, a street and the lane beside it)
 // the ground had been lowered under both, and each verge ran down into the hollow between them. There the verge goes level to the middle instead, where it meets the
 // one from the other side: whole up to 6 m from kerb to kerb, and less and less of it up to 8.5 m; a splitter island at a roundabout, between the two one-lane halves of a
 // main road, also where it is wider and at its broad end (22 December 2026).
 const LID_MAX=14,half=ri=>(R[ri].road.type==='tertiary'||R[ri].road.type==='secondary')&&R[ri].hw<2.35;let mine=-1; // mine: the road whose verge is being made
 const lids=new Map();let overLids=false; // lids: those level verges by 8 m cell; the ring of a roundabout and the junction corners come after them and end on them
 function footing(x,z){let top=meshAt(x,z);if(overLids)for(const c of lids.get(Math.floor(x/8)*65536+Math.floor(z/8))||[])for(let h=0;h<2;h++){const p=0,q=h?6:3,r=h?9:6,d=(c[q+2]-c[r+2])*(c[p]-c[r])+(c[r]-c[q])*(c[p+2]-c[r+2]);if(Math.abs(d)<1e-9)continue;
   const u=((c[q+2]-c[r+2])*(x-c[r])+(c[r]-c[q])*(z-c[r+2]))/d,v=((c[r+2]-c[p+2])*(x-c[r])+(c[p]-c[r])*(z-c[r+2]))/d,w=1-u-v;if(u<-1e-6||v<-1e-6||w<-1e-6)continue;top=Math.max(top,u*c[p+1]+v*c[q+1]+w*c[r+1]);}return top;}
 function keepLid(...c){for(let i=Math.floor(Math.min(c[0],c[3],c[6],c[9])/8);i<=Math.floor(Math.max(c[0],c[3],c[6],c[9])/8);i++)for(let j=Math.floor(Math.min(c[2],c[5],c[8],c[11])/8);j<=Math.floor(Math.max(c[2],c[5],c[8],c[11])/8);j++){const k=i*65536+j;if(!lids.has(k))lids.set(k,[]);lids.get(k).push(c);}}
 // How fast the gap to the other road widens along the verge: little where two roads run side by side, much at the corner of a junction, which keeps its slope.
 function widening(x,z,nx,nz,y,gap){let most=null;for(const s of [-2,2]){const ax=x-nz*s,az=z+nx*s,from=Math.min(.6,gap/2);if(onRoad(ax+nx*from,az+nz*from,y))continue;for(let d=Math.max(from,gap-2.5);d<=gap+2.5;d+=.25)if(onRoad(ax+nx*d,az+nz*d,y)){most=Math.max(most??0,Math.abs(d-gap)/2);break;}else if(d+.25>gap+2.5)most=9;}return most??9;}
 function lid(x,z,nx,nz,y){for(let d=.5;d<=LID_MAX;d+=.5){if(!onRoad(x+nx*d,z+nz*d,y))continue;let lo=d-.5,hi=d;for(let k=0;k<3;k++){const m=(lo+hi)/2;if(onRoad(x+nx*m,z+nz*m,y))hi=m;else lo=m;}
   const other=heightAt(x+nx*(hi+.05),z+nz*(hi+.05));if(hi<1||other===null||Math.abs(other-y)>1.2)return null;const D=hi/2+.15,Y=(y+other)/2;if(Y-meshAt(x+nx*hi/2,z+nz*hi/2)<.25)return null;const split=(mine>=0?half(mine):asphaltAt(x-nx*(KERB+.3),z-nz*(KERB+.3),y)!==null&&half(topRoad))&&asphaltAt(x+nx*(hi+KERB+.3),z+nz*(hi+KERB+.3),other)!==null&&half(topRoad),k=Math.min(1,split?(LID_MAX-hi)/4:(8.5-hi)/2.5,split?1:(.8-widening(x,z,nx,nz,y,hi))/.3);return k>.02?{d:D,y:Y,k}:null;}
  return null;}
 const rims=[]; // the outer edges of the level verges and the ends of their runs, with the direction away from them
 function verge(ex,ey,ez,enx,enz){ // outer kerb edge points with outward normals
  const n=ex.length,px=[],py=[],pz=[],pd=[],ps=[],held=[]; // ps: the slope of a verge that ends level with another road, or undefined; held: it ends at the top of a wall
  for(let k=0;k<n;k++){const x=ex[k],z=ez[k],g0=footing(x,z);if(ey[k]-g0<.1||inner(x,z,enx[k],enz[k])){px.push(x);py.push(ey[k]);pz.push(z);pd.push(0);continue;}
   let reach=8;if(k>0&&k<n-1){const ax=x-ex[k-1],az=z-ez[k-1],bx=ex[k+1]-x,bz=ez[k+1]-z,cr=ax*bz-az*bx,la=Math.hypot(ax,az),lb=Math.hypot(bx,bz),lc=Math.hypot(ex[k+1]-ex[k-1],ez[k+1]-ez[k-1]);
    // Bending towards the outward normal (a loop's inside): the batter would cross itself, so stay within 60 % of the bend radius.
    if(la>.01&&lb>.01&&Math.abs(cr)>1e-6&&((ex[k-1]+ex[k+1])/2-x)*enx[k]+((ez[k-1]+ez[k+1])/2-z)*enz[k]>0)reach=Math.max(.5,Math.min(8,.6*la*lb*lc/(2*Math.abs(cr))));}
   let d=.5;for(;d<=reach;d+=d<1?.5:1){if(onRoad(x+enx[k]*d,z+enz[k]*d,ey[k])){d=Math.max(0,d-(d<1.5?.5:1));break;}if(ey[k]-SLOPE*d<=footing(x+enx[k]*d,z+enz[k]*d)+.03)break;}d=Math.min(d,reach);
   const edge=terraces?.any&&d>0?terraces.crossing(x-enx[k]*.3,z-enz[k]*.3,x+enx[k]*Math.max(d,2.6),z+enz[k]*Math.max(d,2.6),1):null; // a wall holds this road up: level ground out to its edge
   if(edge){const D=Math.max(0,edge.t*(Math.max(d,2.6)+.3)-.3),y=Math.min(ey[k],edge.top+.02);px.push(x+enx[k]*D);py.push(y);pz.push(z+enz[k]*D);pd.push(D);held[k]=true;if(D>0)ps[k]=(y-ey[k])/D;continue;}
   if(d<=0){px.push(x);py.push(ey[k]);pz.push(z);pd.push(0);continue;}
   const over=(reach===8||mine<0)&&lid(x,z,enx[k],enz[k],ey[k]);if(over){const gx=footing(x+enx[k]*d,z+enz[k]*d)-.02,D=d+(over.d-d)*over.k,y=gx+(over.y-gx)*over.k;ps[k]=(y-ey[k])/D;px.push(x+enx[k]*D);py.push(y);pz.push(z+enz[k]*D);pd.push(D);continue;}
   const qx=x+enx[k]*d,qz=z+enz[k]*d;px.push(qx);py.push(footing(qx,qz)-.02);pz.push(qz);pd.push(d);}
  // A strip between two edge points must not cover a road either (one end stopped short, the other ran on): halve both ends while a sample inside it lies on one.
  const put=(k,d)=>{if(d<.25)d=0;pd[k]=d;if(d>0){px[k]=ex[k]+enx[k]*d;pz[k]=ez[k]+enz[k]*d;py[k]=ps[k]!==undefined?ey[k]+ps[k]*d:footing(px[k],pz[k])-.02;}else{px[k]=ex[k];py[k]=ey[k];pz[k]=ez[k];}};
  for(let k=0;k+1<n;k++)for(let it=0;it<4&&(pd[k]>0||pd[k+1]>0);it++){let hit=false;
   for(const [u,v] of QS){const ax=ex[k]+(ex[k+1]-ex[k])*u,az=ez[k]+(ez[k+1]-ez[k])*u,bx=px[k]+(px[k+1]-px[k])*u,bz=pz[k]+(pz[k+1]-pz[k])*u;if(onRoad(ax+(bx-ax)*v,az+(bz-az)*v,ey[k])){hit=true;break;}}
   if(!hit)break;if(it===3){put(k,0);put(k+1,0);}else{put(k,pd[k]/2);put(k+1,pd[k+1]/2);}}
  for(let k=0;k+1<n;k++)if(pd[k]>0||pd[k+1]>0){const c=[ex[k],ey[k],ez[k],px[k],py[k],pz[k],px[k+1],py[k+1],pz[k+1],ex[k+1],ey[k+1],ez[k+1]];quad(stores.verge,3,0,...c);if(ps[k]===undefined&&ps[k+1]===undefined)continue;keepLid(...c);if(held[k]||held[k+1])continue;const tx=ex[k+1]-ex[k],tz=ez[k+1]-ez[k],tl=Math.hypot(tx,tz)||1;
   rims.push([c[3],c[4],c[5],c[6],c[7],c[8],enx[k],enz[k],enx[k+1],enz[k+1]]);if(k===0)rims.push([c[0],c[1],c[2],c[3],c[4],c[5],-tx/tl,-tz/tl,-tx/tl,-tz/tl]);if(k+2===n)rims.push([c[9],c[10],c[11],c[6],c[7],c[8],tx/tl,tz/tl,tx/tl,tz/tl]);}
 }
 // A kerb band that lies across another road's carriageway (a side road whose ribbon runs on beside the main road, two junctions close together), or along an aisle
 // inside a car park, is no kerb: it is covered with asphalt, from the carriageway's edge out to the other surface (22 December 2026).
 const lots=[...(data?.areas||[]).filter(a=>a.type==='parking'),...(data?.roadside?.parking||[]),...(data?.schoolyard?.lots||[]).filter(l=>l.k!=='street')].map(a=>{const xs=a.p.map(v=>v[0]),zs=a.p.map(v=>v[1]);return {p:a.p,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};});
 const inLot=(x,z)=>lots.some(l=>x>l.x0&&x<l.x1&&z>l.z0&&z<l.z1&&inPoly(l.p,x,z));
 // The carriageway (class 0) at about this level under or over a point, or null; topRoad: whose it is.
 let topRoad=-1;
 function asphaltAt(x,z,y){const i=Math.floor(x/8)-grid.GX,j=Math.floor(z/8)-grid.GZ;if(i<0||i>=grid.GW||j<0||j>=grid.GH)return null;const c=j*grid.GW+i,box=grid.box;let top=null;
  for(let k=grid.start[c],e=grid.start[c+1];k<e;k++){const t=grid.ids[k],b4=4*t;if(TC[t]!==0||x<box[b4]||x>box[b4+2]||z<box[b4+1]||z>box[b4+3])continue;const o=t*9,px=T9[o],pz=T9[o+2],qx=T9[o+3],qz=T9[o+5],rx=T9[o+6],rz=T9[o+8],d=(qz-rz)*(px-rx)+(rx-qx)*(pz-rz);if(Math.abs(d)<1e-9)continue;
   const u=((qz-rz)*(x-rx)+(rx-qx)*(z-rz))/d,v=((rz-pz)*(x-rx)+(px-rx)*(z-rz))/d,w=1-u-v;if(u<0||v<0||w<0)continue;const h=u*T9[o+1]+v*T9[o+4]+w*T9[o+7];if(Math.abs(h-y)<.5&&(top===null||h>top)){top=h;topRoad=TR[t];}}return top;}
 const RAMP=6,ramps=[],ringRoads=new Set(ribs.filter(r=>r.plane).flatMap(r=>r.roads)),mended=[],shared=(x,z)=>{const i=Math.floor(x/8)-grid.GX,j=Math.floor(z/8)-grid.GZ;return i>=0&&i<grid.GW&&j>=0&&j<grid.GH&&grid.multi[j*grid.GW+i]>0;}; // shared: more than one road is drawn in this cell
 function mend(ri,ex,ey,ez,enx,enz,under=.06){const service=R[ri].road.type==='service',pieces=[];let last=null; // last: the piece just before, if the next one goes on where it ends
  for(let k=0;k+1<ex.length;k++){const L=Math.hypot(ex[k+1]-ex[k],ez[k+1]-ez[k]);if(L<.05)continue;
   const others=shared(ex[k],ez[k])||shared(ex[k+1],ez[k+1])||shared((ex[k]+ex[k+1])/2,(ez[k]+ez[k+1])/2),lot=service&&(inLot(ex[k],ez[k])||inLot(ex[k+1],ez[k+1]));if(!others&&!lot){last=null;continue;}
   const m=Math.max(1,Math.ceil(L/.8)),most=enx[k]*enx[k+1]+enz[k]*enz[k+1]<.9?1:4,N=t=>[enx[k]+(enx[k+1]-enx[k])*t,enz[k]+(enz[k+1]-enz[k])*t],q=(t,o)=>{const [u,w]=N(t);return [ex[k]+(ex[k+1]-ex[k])*t-u*o,ey[k]+(ey[k+1]-ey[k])*t,ez[k]+(ez[k+1]-ez[k])*t-w*o];};
   // For every 0.8 m: the road whose asphalt the kerb lies on (what is on top there shows its colour), or one that begins less than half a metre beyond it; -1: a real kerb.
   const on=[];for(let i=0;i<m;i++){let of=-1,out=.02;for(const o of [.35,.05]){const c=q((i+.5)/m,KERB*o);if(others&&asphaltAt(c[0],c[2],c[1])!==null){of=topRoad;break;}if(lot&&inLot(c[0],c[2])){of=ri;break;}}
    if(of<0&&others){const c=q((i+.5)/m,-.45);if(asphaltAt(c[0],c[2],c[1])!==null){of=topRoad;out=.5;}}on.push(of*2+(out>.1?1:0));}
   for(let i=0;i<m;){let e=i+1;while(e<m&&on[e]===on[i]&&e-i<most)e++;if(on[i]<0)last=null;else{const a=i/m,b=e/m,o=on[i]%2?-.5:-.02,I0=q(a,KERB+under),I1=q(b,KERB+under),O0=q(a,o),O1=q(b,o),y=p=>Math.max(p[1]+.02,(asphaltAt(p[0],p[2],p[1])??-1e9)+.008); // pieces of 3.2 m at most (0.8 m round a corner), so that they follow both surfaces
     const piece={ri:on[i]>>1,o,p:[[I0[0],I0[1]+KERB_DROP-.004,I0[2]],[O0[0],y(O0),O0[2]],[O1[0],y(O1),O1[2]],[I1[0],I1[1]+KERB_DROP-.004,I1[2]]],n:[N(a),N(b)],t:[(ex[k+1]-ex[k])/L,(ez[k+1]-ez[k])/L],from:null,to:null};
     if(last&&last.o===o){last.to=piece;piece.from=last;}pieces.push(piece);last=piece;}i=e;}}
  // Where the other road lies lower the cover ended up to 30 cm over it, and from the car's height the kerb showed under its edge as a white line across the junction. A ramp of 1:RAMP leads
  // its outer edge and its open ends down to the other road; pieces that go on into each other share its corners (23 December 2026).
  // foot: where the ramp from p meets the other asphalt; p itself where that is as high already; null where there is none, or it is a roundabout's (all of one plane).
  const foot=(p,[x,z])=>{const l=Math.hypot(x,z)||1;let at=null;for(let d=.06;d<=RAMP*.75;d+=.12){const u=p[0]+x/l*d,w=p[2]+z/l*d,line=p[1]-d/RAMP,h=asphaltAt(u,w,line);if(h===null||ringRoads.has(topRoad))break;if(!at&&h>p[1]-.006)return p;at=[u,Math.max(h+.004,line),w];if(h>=line-.004)break;}return at;};
  // One triangle of a ramp, unless it is a sliver or folds up steeply (where the corner of a kerb turns in on itself).
  const lay=(ri,a,b,c)=>{if(!a||!b||!c)return;const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],n=Math.abs(uz*vx-ux*vz);if(n<.004||Math.hypot(uy*vz-uz*vy,ux*vy-uy*vx)>n*.3)return;ramps.push([ri,...a,...b,...c]);};
  const round=(ri,p,u,a,v,b)=>{let last=a;for(let k=1;k<=4;k++){const next=k<4?foot(p,[u[0]*(4-k)+v[0]*k,u[1]*(4-k)+v[1]*k]):b;lay(ri,p,last,next);last=next;}}; // round an open corner, from direction u to v
  for(const c of pieces){const [i0,o0,o1,i1]=c.p,[tx,tz]=c.t;mended.push([c.ri,...i0,...o0,...o1,...i1]);
   const f=c.from?c.from.g:foot(o0,c.n[0]),g=c.g=foot(o1,c.n[1]);lay(c.ri,o0,f,g);lay(c.ri,o0,g,o1);
   if(!c.from){const a=foot(i0,[-tx,-tz]),b=foot(o0,[-tx,-tz]);lay(c.ri,i0,a,b);lay(c.ri,i0,b,o0);round(c.ri,o0,[-tx,-tz],b,c.n[0],f);}
   if(!c.to){const a=foot(i1,[tx,tz]),b=foot(o1,[tx,tz]);lay(c.ri,i1,b,a);lay(c.ri,i1,o1,b);round(c.ri,o1,c.n[1],g,[tx,tz],b);}}}
 if(tr){for(const rib of [...ribs.filter(r=>!r.plane),...ribs.filter(r=>r.plane)]){if(rib.bridge)continue;overLids=!!rib.plane;const {st,sc,hw,wp,wm}=rib,n=st.X.length;mine=rib.roads[0];for(const ri of rib.roads)own[ri]=1;
   for(const side of [1,-1]){const ex=[],ey=[],ez=[],nx=[],nz=[];for(let k=0;k<n;k++){const o=(hw+KERB)*side*sc.MF[k];ex.push(st.X[k]+sc.NX[k]*o);ez.push(st.Z[k]+sc.NZ[k]*o);ey.push(rib.plane?rib.plane(ex[k],ez[k])-KERB_DROP:st.Y[k]-KERB_DROP+(side>0?wp[k]:wm[k]));nx.push(sc.NX[k]*side);nz.push(sc.NZ[k]*side);}verge(ex,ey,ez,nx,nz);if(!rib.plane)mend(rib.roads[0],ex,ey,ez,nx,nz);}for(const ri of rib.roads)own[ri]=0;}
  overLids=true;mine=-1;for(const e of edges){const a=[e.map(p=>p.x),e.map(p=>p.y),e.map(p=>p.z),e.map(p=>p.nx),e.map(p=>p.nz)];verge(...a);mend(e.ri??0,...a,.32);}
  // Where nothing meets a level verge from the other side it would end in the air: a bank from its edge down to what lies there.
  for(const [ax,ay,az,bx,by,bz,nax,naz,nbx,nbz] of rims){const foot=(x,y,z,nx,nz)=>{if(y-footing(x+nx*.3,z+nz*.3)<.12||onRoad(x+nx*.3,z+nz*.3,y))return null;let d=.3;for(;d<4;d+=.3){if(onRoad(x+nx*(d+.3),z+nz*(d+.3),y))break;if(y-.8*d<=footing(x+nx*d,z+nz*d)+.03)break;}return [x+nx*d,footing(x+nx*d,z+nz*d)-.02,z+nz*d];};
   const f=foot(ax,ay,az,nax,naz),g=foot(bx,by,bz,nbx,nbz);if(f||g)quad(stores.verge,3,0,ax,ay,az,...(f||[ax,ay-.02,az]),...(g||[bx,by-.02,bz]),bx,by,bz);}
  // The strip of ground behind each terrace wall, from its edge back to where the ground is that high, to a road or to the next wall.
  if(terraces?.any){overLids=true;for(const w of terraces.walls){for(const p of w.pts){p.strip=p.top-p.foot>=terraces.LEAST&&!onRoad(p.x,p.z,p.top);if(!p.strip)continue;p.low=Math.min(p.foot,meshAt(p.x,p.z),meshAt(p.x-p.nx*.5,p.z-p.nz*.5))-.25;
     const X=t=>p.x+p.nx*t,Z=t=>p.z+p.nz*t;let t=.4;p.backY=null;for(;t<6.5;t+=.3){if(onRoad(X(t),Z(t),p.top)){p.backY=Math.min(p.top,heightAt(X(t),Z(t))-.02);break;}const c=terraces.crossing(X(t-.3),Z(t-.3),X(t),Z(t),-1);if(c&&t>.7){p.backY=Math.min(p.top,c.foot+.05);break;}const g=meshAt(X(t),Z(t));if(g>=p.top-.04&&t>1){p.backY=g+.02;break;}}
     if(p.backY===null){t=6.5;p.backY=meshAt(X(t),Z(t))+.02;}p.back=t;}
    for(let k=0;k+1<w.pts.length;k++){const a=w.pts[k],b=w.pts[k+1];if(!a.strip||!b.strip)continue;const c=(p,o,y)=>[p.x+p.nx*o,y,p.z+p.nz*o];quad(stores.verge,3,0,...c(a,.1,a.top),...c(a,a.back,a.backY),...c(b,b.back,b.backY),...c(b,.1,b.top));}}}
  for(const [ri,...c] of mended)quad(stores.patch,0,ri,...c);for(const [ri,...c] of ramps)tri(stores.patch,0,ri,...c);buildGrid();}
 // Lane lines on marked roads (LINES, from road photos), in pieces of 1.5 m wherever a ribbon (not a patch) lies, just above the asphalt, and never over a zebra crossing.
 const dashes=[],edgeLines=[],byChain=new Map(),zebras=(data.street?.crossings||[]).filter(c=>c.z||c.m);for(const rb of geo.ribbons){if(!byChain.has(rb.c))byChain.set(rb.c,[]);byChain.get(rb.c).push(rb);}
 for(const [c,list] of byChain){if(!c.ri.some(ri=>R[ri].road.mark)||c.plane)continue;let i=0; // a roundabout ring has no centre line
  const pos=sv=>{while(i<c.s.length-2&&c.s[i+1]<=sv)i++;while(i>0&&c.s[i]>sv)i--;const f=Math.max(0,Math.min(1,(sv-c.s[i])/((c.s[i+1]-c.s[i])||1))),dx=c.x[i+1]-c.x[i],dz=c.z[i+1]-c.z[i],l=Math.hypot(dx,dz)||1;return {x:c.x[i]+dx*f,z:c.z[i]+dz*f,nx:-dz/l,nz:dx/l,y:c.at(sv)+.04};};
  const strip=(a,b,o,w)=>[[o+w,a],[o-w,a],[o-w,b],[o+w,b]].map(([q,p])=>[p.x+p.nx*q,p.y,p.z+p.nz*q]);
  for(let cell=3;cell<c.len-2;cell+=12)for(const [kinds,offs,half,store,runs] of PAINT)for(const [from,to] of runs){
   const s0=cell+from,s1=cell+to,rb=s1<c.len-2&&list.find(rb=>s0>=rb.s0+.5&&s1<=rb.s1-.5);if(!rb||!R[c.ri[Math.min(c.ri.length-1,Math.round(s0/c.len*(c.ri.length-1)))]].road.mark)continue;
   const a=pos(s0),b=pos(s1),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;if(!kinds.includes(lineAt(mx,mz)))continue;
   if(zebras.some(q=>{const dx=mx-q.p[0],dz=mz-q.p[1];return Math.abs(dx*a.nx+dz*a.nz)<6&&Math.abs(dx*a.nz-dz*a.nx)<3;}))continue;
   for(const o of store==='edge'?[rb.hw-.3,.3-rb.hw]:offs)(store==='edge'?edgeLines:dashes).push(strip(a,b,o,half));}}
 // Highest drawn road at (x,z), or null off the road. With near (a level), the highest surface no more than 1.5 m above it, if there is one: a road under a bridge deck stays on its road.
 function heightAt(x,z,near){if(!grid)buildGrid();const i=Math.floor(x/8)-grid.GX,j=Math.floor(z/8)-grid.GZ;if(i<0||i>=grid.GW||j<0||j>=grid.GH)return null;const c=j*grid.GW+i,ids=grid.ids,box=grid.box;let top=null;
  for(let k=grid.start[c],e=grid.start[c+1];k<e;k++){const t=ids[k],b4=4*t;if(x<box[b4]-.001||x>box[b4+2]+.001||z<box[b4+1]-.001||z>box[b4+3]+.001)continue;const o=t*9,px=T9[o],py=T9[o+1],pz=T9[o+2],qx=T9[o+3],qy=T9[o+4],qz=T9[o+5],rx=T9[o+6],ry=T9[o+7],rz=T9[o+8],d=(qz-rz)*(px-rx)+(rx-qx)*(pz-rz);if(Math.abs(d)<1e-9)continue;
   const u=((qz-rz)*(x-rx)+(rx-qx)*(z-rz))/d,v=((rz-pz)*(x-rx)+(px-rx)*(z-rz))/d,w=1-u-v;if(u<-2e-4||v<-2e-4||w<-2e-4)continue;const y=u*py+v*qy+w*ry;if(near!==undefined&&y>near+1.5)continue;if(top===null||y>top)top=y;}return top===null&&near!==undefined?heightAt(x,z):top;}
 // The ground as it is seen: the ground mesh, or the verge strip over it where there is one (the verges are indexed on first use).
 let vgrid=null;
 function groundTop(x,z){let top=meshAt(x,z);if(!vgrid){const a=stores.verge.a;vgrid=gridOf(stores.verge.n/15,(t,b,o)=>{const q=15*t+3;b[o]=Math.min(a[q],a[q+3],a[q+6],a[q+9]);b[o+1]=Math.min(a[q+2],a[q+5],a[q+8],a[q+11]);b[o+2]=Math.max(a[q],a[q+3],a[q+6],a[q+9]);b[o+3]=Math.max(a[q+2],a[q+5],a[q+8],a[q+11]);});}
  const i=Math.floor(x/8)-vgrid.GX,j=Math.floor(z/8)-vgrid.GZ;if(i<0||i>=vgrid.GW||j<0||j>=vgrid.GH)return top;const c=j*vgrid.GW+i,a=stores.verge.a;
  for(let k=vgrid.start[c];k<vgrid.start[c+1];k++){const q=vgrid.ids[k]*15+3;
   for(let h=0;h<2;h++){const p0=q,p1=q+(h?6:3),p2=q+(h?9:6),d=(a[p1+2]-a[p2+2])*(a[p0]-a[p2])+(a[p2]-a[p1])*(a[p0+2]-a[p2+2]);if(Math.abs(d)<1e-9)continue;
    const u=((a[p1+2]-a[p2+2])*(x-a[p2])+(a[p2]-a[p1])*(z-a[p2+2]))/d,v=((a[p2+2]-a[p0+2])*(x-a[p2])+(a[p0]-a[p2])*(z-a[p2+2]))/d,w=1-u-v;if(u<-1e-6||v<-1e-6||w<-1e-6)continue;const y=u*a[p0+1]+v*a[p1+1]+w*a[p2+1];if(y>top)top=y;}}
  return top;}
 // The ground as it is seen under an outline (holes: outlines left out): fn(a,b,c,part) for every piece, corners [x,y,z] on the very faces that are drawn (ground mesh and
 // verges), cut along their edges, so that a car park or a painted line laid on it follows every crease (22 December 2026). part: the number of the outline's own triangle.
 // joined: the outline's triangles are put together into convex pieces first, for the same surface with fewer triangles.
 function joined(tris){const parts=tris.map(t=>t.slice()),turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const p=parts[i],q=parts[j];let one=null;
   for(let k=0;k<p.length&&!one;k++){const a=p[k],b=p[(k+1)%p.length],m=q.indexOf(b);if(m<0||q[(m+1)%q.length]!==a)continue;
    one=[...p.slice(k+1),...p.slice(0,k+1)];for(let n=2;n<q.length;n++)one.push(q[(m+n)%q.length]);if(one.some((v,n)=>turn(one[(n+one.length-1)%one.length],v,one[(n+1)%one.length])<-1e-9))one=null;}
   if(one){parts[i]=one;parts.splice(j,1);j=i;}}
  return parts;}
 function onGround(T,poly,holes,fn,join=false){if(!tr)return;groundTop(poly[0][0],poly[0][1]);const all=[...poly,...holes.flat()],a=stores.verge.a,ccw=t=>(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0])<0?[t[0],t[2],t[1]]:t;
  const cut=(q,p,r)=>{const out=[],side=v=>(r[0]-p[0])*(v[1]-p[1])-(r[1]-p[1])*(v[0]-p[0]);for(let i=0;i<q.length;i++){const u=q[i],v=q[(i+1)%q.length],m=side(u),n=side(v);if(m>=0)out.push(u);if((m>0&&n<0)||(m<0&&n>0)){const t=m/(m-n);out.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t]);}}return out;};
  T.ShapeUtils.triangulateShape(poly.map(v=>new T.Vector2(v[0],v[1])),holes.map(h=>h.map(v=>new T.Vector2(v[0],v[1])))).map(f=>ccw(f.map(i=>all[i]))).reduce((l,q,i,t)=>join?i?l:joined(t):t,[]).forEach((q,part)=>{const xs=q.map(v=>v[0]),zs=q.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
   const lay=face=>{const w=ccw(face),[A,B,C]=w,d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(d)<1e-9)return;let c=q;for(let k=0;k<3&&c.length>2;k++)c=cut(c,w[k],w[(k+1)%3]);if(c.length<3)return;
    const v=c.map(o=>{const u=((B[1]-C[1])*(o[0]-C[0])+(C[0]-B[0])*(o[1]-C[1]))/d,t=((C[1]-A[1])*(o[0]-C[0])+(A[0]-C[0])*(o[1]-C[1]))/d;return [o[0],u*A[2]+t*B[2]+(1-u-t)*C[2],o[1]];});for(let k=1;k<v.length-1;k++)fn(v[0],v[k],v[k+1],part);};
   const G=(i,j)=>{const x=tr.x0+i*GRID,z=tr.z0+j*GRID;return [x,z,meshAt(x,z)];};
   for(let j=Math.floor((z0-tr.z0)/GRID);j<=(z1-tr.z0)/GRID;j++)for(let i=Math.floor((x0-tr.x0)/GRID);i<=(x1-tr.x0)/GRID;i++){if(fineCell(i,j,(A,B,C)=>lay([A,B,C])))continue;lay([G(i,j),G(i+1,j),G(i+1,j+1)]);lay([G(i,j),G(i+1,j+1),G(i,j+1)]);}
   const seen=new Set();for(let j=Math.floor(z0/8)-vgrid.GZ;j<=Math.floor(z1/8)-vgrid.GZ;j++)for(let i=Math.floor(x0/8)-vgrid.GX;i<=Math.floor(x1/8)-vgrid.GX;i++){if(i<0||i>=vgrid.GW||j<0||j>=vgrid.GH)continue;const c=j*vgrid.GW+i;
    for(let k=vgrid.start[c];k<vgrid.start[c+1];k++){const id=vgrid.ids[k];if(seen.has(id))continue;seen.add(id);const o=id*15+3,p=n=>[a[o+3*n],a[o+3*n+2],a[o+3*n+1]];lay([p(0),p(1),p(2)]);lay([p(0),p(2),p(3)]);}}});}
 // A car park's asphalt: `lift` over the ground, but where a road crosses it or runs along it, it meets the road's edge and goes on under it. It lay up to 5 cm over the road
 // along the edges, and what lies wholly under a road is not drawn (22 December 2026). fn as in onGround.
 function carPark(T,poly,lift,fn){const road=(x,z,y)=>{const h=heightAt(x,z,y);return h!==null&&Math.abs(h-y)<1?h:null;};
  onGround(T,poly,[],(a,b,c,part)=>{
   if([[.8,.1],[.1,.8],[.1,.1],[.34,.33]].every(([u,v])=>{const w=1-u-v;return groundTop(a[0]*u+b[0]*v+c[0]*w,a[2]*u+b[2]*v+c[2]*w)>a[1]*u+b[1]*v+c[1]*w+.015;}))return; // the ground under a verge: the verge has its own piece
   let on=0;const v=[a,b,c].map(([x,y,z])=>{const h=road(x,z,y);if(h===null)return [x,y+lift,z];on++;return [x,y>h-.02?h+.008:Math.min(y+lift,h-.01),z];});
   if(on===3&&road((a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3,(a[1]+b[1]+c[1])/3)!==null)return;fn(...v,part);},true);}
 // The car's centre line along an edge path: the road geometry's plan, at the height of the drawn surface (which tilts into a steep junction and may lie over another road).
 // Checked every half metre, and each sample takes the highest surface of its neighbours too, so the line has risen before a step in the surface, not after it.
 const edgeLine=(path,lift=0)=>{const line=geo.edgeLine(path,lift),pts=[];
  for(let i=0;i<line.length;i++){const q=line[i],p=line[i-1],n=p?Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.5)):1;
   for(let k=1;k<=n;k++){const t=k/n;pts.push(p?[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]:q);}}
  const need=pts.map(p=>{const top=heightAt(p[0],p[1],p[2]-lift);return top===null?-1e9:top+lift+.02;});
  return pts.map((p,i)=>{const y=Math.max(need[i],i>0?need[i-1]:-1e9,i+1<pts.length?need[i+1]:-1e9);return [p[0],p[1],y>-1e8?y:p[2]];});};
 // paint(fn): fn(cls,road,n,c,flip) once per primitive (n corners, c = x,y,z per corner, reused; flip: a quad split along its other diagonal, corners 1,2,3,0).
 const scratch=new Float64Array(12);
 function paint(fn,which=['ribbon','patch','verge']){for(const w of which){const s=stores[w].a,N=stores[w].n;for(let o=0;o<N;){const cls=s[o]&7,flip=(s[o]&8)>0,ri=s[o+1],n=s[o+2];for(let k=0;k<n*3;k++)scratch[k]=s[o+3+k];fn(cls,R[ri].road,n,scratch,flip,w);o+=3+n*3;}}}
 const view=w=>{const out=[];paint((cls,road,n,c,flip)=>{const corners=[];for(let k=0;k<n;k++)corners.push([c[3*k],c[3*k+1],c[3*k+2]]);out.push({road,kerb:cls===1||cls===4,grass:cls===2,flip,x:c[0],z:c[2],corners});},[w]);return out;};
 const lazy=(w)=>{let v=null;return {get:()=>v||(v=view(w))};};
 // where two roads run together the higher one is what is seen: no line under it
 const seen=d=>d.every(([x,y,z])=>{const h=heightAt(x,z,y);return h!==null&&y-h>.01&&y-h<.09;}),lines=dashes.length+edgeLines.length;for(const list of [dashes,edgeLines]){const keep=list.filter(seen);list.length=0;for(const d of keep)list.push(d);}
 const surface={dashes,edgeLines,linesHidden:lines-dashes.length-edgeLines.length,heightAt,asphaltAt,meshAt,lowerAt,terraces,fineCell,fine,finePoint:k=>vT(ids[k]),groundTop,onGround,carPark,mended:mended.length,edgeLine,paint,geometry:geo,turning};
 Object.defineProperties(surface,{quads:lazy('ribbon'),extra:lazy('patch'),verges:lazy('verge')});
 return surface;
}
