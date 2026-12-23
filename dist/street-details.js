import {roadWidth,streetSegments,segmentIndex,projectPoint} from './transit-geometry.js';
import {layPath,createBeds} from './path-bed.js';
import {ROAD as ROAD_LOOK,PATH as PATH_LOOK} from './look.js'; // the colours of the road, kerbs and paths are decided in look.js
// Street details drawn the Norwegian way, from data.street (add-street-details.py reads them from OpenStreetMap; tags and
// what is approximate: docs/street-details.md): gangfelt with signs, haitenner at give-way points, stop lines, raised and
// painted traffic islands, turning circles, speed tables, sidewalks and gang- og sykkelvei, street lamps. Everything on the
// road stands on roadTop() and everything beside it on ground() (the ground as it is seen: the world passes the verge strips over the ground mesh, else height), so the road surface can change without touching this.
const WHITE='#f1f1e8',KERB=PATH_LOOK.kerbStone,PAVING=PATH_LOOK.paving,GRASS=ROAD_LOOK.island,POLE='#7f898d',BLUE='#1f57a8',RED='#c62330';
const ROAD=ROAD_LOOK.asphalt,GRAVEL=ROAD_LOOK.gravel,ROAD_KERB=ROAD_LOOK.kerb; // as world.js draws the road
export const COLOURS={WHITE,KERB,TABLE:'#747b7e'}; // for the test
const MARK=.06; // markings float this far above the asphalt, over the centre-line dashes (4 cm): enough for the depth buffer at a distance, not enough to see
export const PATH_WIDTH={sidewalk:2.2,cycleway:3},KERB_BAND=.7,PATH_GAP=.4; // road-surface.js draws a kerb band .7 m wider than the carriageway on each side
const PATH_LIFT={sidewalk:.11,cycleway:.12},PATH_COLOUR={sidewalk:PATH_LOOK.sidewalk,cycleway:PATH_LOOK.cycleway};
const SURFACE={gravel:'#a49d8b',fine_gravel:'#a49d8b',compacted:'#a8a08b',unpaved:'#a39a83',dirt:'#9b8d72',ground:'#9b8d72',paving_stones:'#b3afa4',cobblestone:'#a7a398',sett:'#a7a398',concrete:'#bdbcb4'};
export const PATH_COLOURS=new Set([...Object.values(PATH_COLOUR),...Object.values(SURFACE)]); // for the test
const TABLE={table:{top:3,ramp:1.5,h:.09},hump:{top:0,ramp:1.8,h:.08}}; // a raised band across the road; the car does not bump
const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l];};
const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [ax,az]=ring[j],[bx,bz]=ring[i];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c;}return c;};
// Douglas-Peucker on a flat list x0,z0,x1,z1,...: the fewest points that keep the line within tol metres, as [x,z] pairs.
function simplify(f,tol){const n=f.length/2,keep=new Uint8Array(n),todo=[[0,n-1]];keep[0]=keep[n-1]=1;
 while(todo.length){const [i,j]=todo.pop();if(j-i<2)continue;const ax=f[2*i],az=f[2*i+1],dx=f[2*j]-ax,dz=f[2*j+1]-az,l2=dx*dx+dz*dz||1e-9;let far=0,at=0;
  for(let k=i+1;k<j;k++){const px=f[2*k]-ax,pz=f[2*k+1]-az,t=Math.max(0,Math.min(1,(px*dx+pz*dz)/l2)),ex=px-t*dx,ez=pz-t*dz,d=ex*ex+ez*ez;if(d>far){far=d;at=k;}}
  if(far>tol*tol){keep[at]=1;todo.push([i,at],[at,j]);}}
 const out=[];for(let i=0;i<n;i++)if(keep[i])out.push([f[2*i],f[2*i+1]]);return out;}

// A line pushed out of the kerbs can double back on itself in the last half metre before a road, or end in a hook: its bed and banks were folded up there (22 December 2026).
// Points less than half a metre apart are one point, and an end piece under a metre and a half that turns off by more than 45 degrees is left out.
function trimmed(r){const q=r.slice(),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);for(let i=q.length-1;i>0&&q.length>2;i--)if(far(q[i],q[i-1])<.5)q.splice(i,1);
 for(let end=0;end<2;end++){while(q.length>2){const a=q[q.length-1],b=q[q.length-2],c=q[q.length-3],l=far(a,b);if(l>1.5||((a[0]-b[0])*(b[0]-c[0])+(a[1]-b[1])*(b[1]-c[1]))/(l*far(b,c)||1)>.7)break;q.pop();}q.reverse();}
 return q;}
// A path (sidewalk, cycleway) kept off the carriageway: samples every metre are pushed out to half a road + kerb band + gap +
// half the path from the nearest road; where the line runs over a carriageway (a crossing, a junction) it is cut. Returns
// polylines with at least 4 m of length.
// The middle of the mapped crossing within 9 m of a point, for the ends of paths (path-bed.js).
export const crossingNear=S=>(x,z)=>{let best=null,d=9;for(const c of S?.crossings||[]){const k=Math.hypot(c.p[0]-x,c.p[1]-z);if(k<d){d=k;best=c.p;}}return best;};
export function fitPath(points,halfWidth,index){
 // The road segments within reach of the path, gathered once (a lookup per sample would cost most of the world's build time).
 const cand=new Set(),reach=10;
 for(let i=0;i<points.length;i++){const a=points[i],b=points[i+1]||a,k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8));for(let j=0;j<k;j++)for(const s of index.near(a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k,reach))cand.add(s);}
 const segs=[...cand].map(([a,b,w])=>{const need=w/2+KERB_BAND+PATH_GAP+halfWidth,dx=b[0]-a[0],dz=b[1]-a[1],m=need+.5;
  return {ax:a[0],az:a[1],dx,dz,l2:dx*dx+dz*dz||1e-9,half:w/2+.05,need,x0:Math.min(a[0],b[0])-m,x1:Math.max(a[0],b[0])+m,z0:Math.min(a[1],b[1])-m,z1:Math.max(a[1],b[1])+m};});
 // The sample (x,z) moved out of the kerb zones; false where it lies on a carriageway or cannot be moved clear.
 let x=0,z=0;
 const fit=()=>{for(let pass=0;pass<3;pass++){let moved=false;
   for(const s of segs){if(x<s.x0||x>s.x1||z<s.z0||z>s.z1)continue;
    const t=Math.max(0,Math.min(1,((x-s.ax)*s.dx+(z-s.az)*s.dz)/s.l2)),qx=s.ax+t*s.dx,qz=s.az+t*s.dz,d=Math.sqrt((x-qx)*(x-qx)+(z-qz)*(z-qz));
    if(d<s.half)return false;if(d<s.need){const f=(s.need-d)/d;x+=(x-qx)*f;z+=(z-qz)*f;moved=true;}}
   if(!moved)return true;}
  for(const s of segs){const t=Math.max(0,Math.min(1,((x-s.ax)*s.dx+(z-s.az)*s.dz)/s.l2));if(Math.hypot(x-s.ax-t*s.dx,z-s.az-t*s.dz)<s.need-.02)return false;}return true;};
 const runs=[];let run=[];
 for(let i=0;i<points.length;i++){const a=points[i],b=points[i+1]||a,k=i<points.length-1?Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]))):1; // samples every metre
  for(let j=0;j<k;j++){x=a[0]+(b[0]-a[0])*j/k;z=a[1]+(b[1]-a[1])*j/k;if(fit())run.push(x,z);else{runs.push(run);run=[];}}}
 runs.push(run);
 return runs.filter(r=>r.length>=4).map(r=>trimmed(simplify(r,.08))).filter(r=>r.reduce((l,p,i)=>i?l+Math.hypot(p[0]-r[i-1][0],p[1]-r[i-1][1]):0,0)>=4);
}
// Trees stay off the paths: world.js's clear() keeps 4 m from a road's edge, from a path only 1.5 m (its width is passed as w-5).
// The island in the middle of a roundabout is one more such segment, a point with the island's diameter as its width.
export function indexStreetDetails({paths,central},index){for(const [a,b,w] of [...paths,...central.map(c=>[c.p,c.p,2*c.rad])]){const len=Math.hypot(b[0]-a[0],b[1]-a[1]),seg=[a,b,w-5];for(let d=0;d<=len;d+=15){const t=len?d/len:0;index(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,{road:seg});}index(b[0],b[1],{road:seg});}}

export function addStreetDetails({T,scene,data,height,roadTop,bucket,quad,tri,box,ribbon,groundPoly,segments,ground=height,surfaceAt=()=>null,lakeAt=()=>null,groundColour=null,turning=[],asphaltAt=surfaceAt}){
 const S=data.street,out={paths:[],lamps:[],bars:[],islands:[],turning:[],central:[],signs:0,beds:createBeds()};if(!S)return out;
 const roads=new Map(data.roads.map(r=>[String(r.id),r])),widthOf=id=>roadWidth(roads.get(id)||{type:'residential'});
 const segs=segments||streetSegments(data.roads),index=segmentIndex(segs); // the drawn (smoothed) centre lines when world.js passes them
 // Speed tables and humps raise everything painted on them: raise(x,z) is the height of the band at that point, and level(x,z) the road under it. A table keeps to its own
 // carriageway: where a road beside it stands higher (an acute junction on a slope) it ends against it instead of climbing over its kerb (22 December 2026).
 const bands=new Map(),cellOf=(i,j)=>i+','+j;
 for(const t of S.tables){const k=cellOf(Math.floor(t.p[0]/16),Math.floor(t.p[1]/16));if(!bands.has(k))bands.set(k,[]);bands.get(k).push(t);}
 let under=Infinity;
 function raise(x,z){let h=0;under=Infinity;const i=Math.floor(x/16),j=Math.floor(z/16);
  for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)for(const t of bands.get(cellOf(i+a,j+c))||[]){const k=TABLE[t.k],dx=x-t.p[0],dz=z-t.p[1],u=Math.abs(dx*t.d[0]+dz*t.d[1]),v=Math.abs(dz*t.d[0]-dx*t.d[1]);
   if(v>widthOf(t.r)/2+.01)continue;const e=u-k.top/2;if(e<=k.ramp+.01){const s=dx*t.d[0]+dz*t.d[1];under=Math.min(under,roadTop(t.p[0]+t.d[0]*s,t.p[1]+t.d[1]*s)+.06+.1*v);}h=Math.max(h,e<=0?k.h:e<k.ramp?k.h*(1-e/k.ramp):0);}
  return h;}
 const top=(x,z,lift=MARK)=>{const h=raise(x,z);return Math.min(roadTop(x,z),under)+h+lift;};
 // A thin four-sided pole, tapering to r1.
 function pole(b,x,z,y0,h,r0,r1,colour){const c=[[1,1],[-1,1],[-1,-1],[1,-1]];for(let i=0;i<4;i++){const [ax,az]=c[i],[bx,bz]=c[(i+1)%4];quad(b,[x+ax*r0,y0,z+az*r0],[x+bx*r0,y0,z+bz*r0],[x+bx*r1,y0+h,z+bz*r1],[x+ax*r1,y0+h,z+az*r1],colour);}}
 // A flat shape on a sign face: (s along the face, v up) to a point, the face looking along (nx,nz) from a pole at (x,z).
 const face=(x,z,nx,nz,y0,off)=>(s,v)=>[x-nz*s+nx*off,y0+v,z+nx*s+nz*off];
 // The road signs are on the driver's right, facing the traffic they are for: gangfelt (blue square, white triangle), vikeplikt (red-rimmed triangle on its point).
 // None stands on a carriageway (23 December 2026): where a road is drawn as two halves the sign on the inner side of one half stood up to 2.2 m out in the other. A sign moves to the
 // nearest free spot: further from its road (out: the way there), or back along it, on the verge or the refuge between the halves. Where there is none it is left out.
 const free=(x,z)=>S.islands.some(o=>!o.f&&inRing(o.p,x,z))||[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].every(([a,c])=>surfaceAt(x+a,z+c)===null);
 function sign(kind,x,z,nx,nz,out_){if(out_&&!free(x,z)){let best=null;for(let back=-1.6;back<=9;back+=.4)for(let o=-.8;o<=2;o+=.2){const cost=Math.abs(back)+2*Math.abs(o),a=x+nx*back+out_[0]*o,c=z+nz*back+out_[1]*o;if((!best||cost<best[0])&&free(a,c))best=[cost,a,c];}
   if(!best)return;[,x,z]=best;}
  const b=bucket(x,z),y=ground(x,z);pole(b,x,z,y,2.5,.045,.04,POLE);out.signs++;(out.signSpots??=[]).push([x,z]);
  if(kind==='gangfelt'){const f=face(x,z,nx,nz,y+1.95,.07),g=face(x,z,nx,nz,y+1.95,.085);quad(b,f(-.32,0),f(.32,0),f(.32,.64),f(-.32,.64),BLUE);tri(b,g(-.2,.1),g(.2,.1),g(0,.52),WHITE);}
  else{const f=face(x,z,nx,nz,y+1.85,.07),g=face(x,z,nx,nz,y+1.85,.085);tri(b,f(-.5,.9),f(.5,.9),f(0,0),RED);tri(b,g(-.29,.74),g(.29,.74),g(0,.24),WHITE);}}
 // A row of white haitenner across a lane: triangles with their points towards the driver, who comes along -d.
 function teeth(x,z,d,r,half,base=.6,pitch=.72,h=.75){const k=Math.max(1,Math.floor(2*half/pitch));
  for(let i=0;i<k;i++){const s=(i-(k-1)/2)*pitch,cx=x+r[0]*s,cz=z+r[1]*s;if(S.islands.some(o=>inRing(o.p,cx,cz)))continue; // none on an island
   const P=(u,v)=>{const px=cx+d[0]*u+r[0]*v,pz=cz+d[1]*u+r[1]*v;return [px,top(px,pz),pz];};
   if(raise(cx,cz)>0){const q=(a,o)=>P(-h/2+h*a,base/2*o*a);for(let n=0;n<4;n++){const a=n/4,e=(n+1)/4;quad(bucket(cx,cz),q(a,-1),q(e,-1),q(e,0),q(a,0),WHITE);quad(bucket(cx,cz),q(a,0),q(e,0),q(e,1),q(a,1),WHITE);}continue;} // on a table: in pieces, as the band under it
   tri(bucket(cx,cz),P(-h/2,0),P(h/2,-base/2),P(h/2,base/2),WHITE);}}
 const stopLine=(x,z,d,r,half)=>{const P=(u,v)=>{const px=x+d[0]*u+r[0]*v,pz=z+d[1]*u+r[1]*v;return [px,top(px,pz),pz];};quad(bucket(x,z),P(-.2,-half),P(-.2,half),P(.2,half),P(.2,-half),WHITE);};
 const right=d=>[-d[1],d[0]]; // the driver's right, with x east and z south

 // ---- Crossings: gangfelt, 0.5 m stripes with 0.5 m gaps side by side across the carriageway ------------------------------
 for(const c of S.crossings){
  const [px,pz]=c.p,[nx,nz]=c.n,tx=nz,tz=-nx,w=widthOf(c.r),b=bucket(px,pz);
  const P=(u,v)=>{const x=px+tx*u+nx*v,z=pz+tz*u+nz*v;return [x,top(x,z),z];}; // u along the road, v across it
  if(c.z||c.m){const k=Math.max(1,Math.floor((w-.3+.5)/1)),span=k-.5,pieces=[-2,0,2].some(u=>raise(px+tx*u,pz+tz*u)>0)?6:1; // on a speed table the stripes follow the ramps
   for(let i=0;i<k;i++){const v0=-span/2+i,v1=v0+.5;out.bars.push([px+nx*(v0+.25),pz+nz*(v0+.25),c.r]);
    for(let m=0;m<pieces;m++){const u0=-1.5+3*m/pieces,u1=-1.5+3*(m+1)/pieces;quad(b,P(u0,v0),P(u0,v1),P(u1,v1),P(u1,v0),WHITE);}}
   if(c.z)for(const s of [1,-1]){const q=[px+nx*s*(w/2+1.3)-tx*s*2.4,pz+nz*s*(w/2+1.3)-tz*s*2.4];sign('gangfelt',q[0],q[1],-tx*s,-tz*s,[nx*s,nz*s]);}}
  else for(const u of [-1.5,1.5])quad(b,P(u-.15,-w/2+.2),P(u-.15,w/2-.2),P(u+.15,w/2-.2),P(u+.15,-w/2+.2),WHITE); // crossing at signals: two lines
 }

 // ---- Give way and stop: haitenner or a stop line across the lane entering the junction, and the sign beside it ------------
 for(const g of S.give_way){const [x,z]=g.p,d=g.d,r=right(d),w=widthOf(g.r),cx=x+r[0]*w/4,cz=z+r[1]*w/4;
  if(g.ow)teeth(x,z,d,r,w/2-.35);else teeth(cx,cz,d,r,w/4-.15); // a one-way lane (the entry beside a splitter island) is given way across its whole width, a two-way road in its right-hand lane
 sign('vikeplikt',x-d[0]*.8+r[0]*(w/2+1.2),z-d[1]*.8+r[1]*(w/2+1.2),-d[0],-d[1],r);}
 // Half the road, or the lanes that lead that way where they are counted (22 December 2026).
 for(const g of [...S.stop,...S.traffic_signals]){const [x,z]=g.p,d=g.d,r=right(d),w=widthOf(g.r),road=roads.get(String(g.r)),n=road?.lanes,q=road?.p,with_=n&&(q.at(-1)[0]-q[0][0])*d[0]+(q.at(-1)[1]-q[0][1])*d[1]>0,
   part=n?w*n[with_?0:1]/(n[0]+n[1]):w/2,o=w/2-part/2;stopLine(x+r[0]*o,z+r[1]*o,d,r,part/2-.1);}

 // ---- Lane markings: dashes between counted lanes, arrows in them (street.markings, from the road photos; 22 December 2026). s: metres along the road, v: metres right of its middle
 for(const m of S.markings||[]){const p=roads.get(String(m.r))?.p;if(!p)continue;
  const P=(s,v)=>{let i=0,l=0,d=s;for(;;i++){l=Math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]);if(d<=l||i===p.length-2)break;d-=l;}const [dx,dz]=unit(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]),x=p[i][0]+dx*d-dz*v,z=p[i][1]+dz*d+dx*v;return [x,top(x,z),z];};
  const colour=m.y?ROAD_LOOK.dash:WHITE,strip=(a,b,h)=>{const k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5)),[us,uv]=unit(b[0]-a[0],b[1]-a[1]),at=(t,o)=>P(a[0]+(b[0]-a[0])*t-uv*o,a[1]+(b[1]-a[1])*t+us*o); // from a to b, (s,v) each, 2h wide, in pieces that follow the road
   for(let j=0;j<k;j++){const c=at(j/k,h);quad(bucket(c[0],c[2]),c,at(j/k,-h),at((j+1)/k,-h),at((j+1)/k,h),colour);}};
  if(m.k==='dash')for(let s=m.s[0];s+m.l<=m.s[1]+.01;s+=m.l+m.g)strip([s,m.v],[s+m.l,m.v],m.w/2);
  else{const {s,v}=m,head=(...q)=>{const c=q.map(([a,o])=>P(s-a,v+o));tri(bucket(c[0][0],c[0][2]),...c,colour);}; // 5 m long, the tip at s
   if(m.t==='ahead'){strip([s-5,v],[s-1.8,v],.11);head([0,0],[1.9,.52],[1.9,-.52]);}
   else{const o=m.t==='right'?1:-1;strip([s-5,v-.35*o],[s-1.45,v-.35*o],.12);strip([s-1.57,v-.36*o],[s-1.25,v+.3*o],.12);head([.95,1.2*o],[2,.45*o],[.55,.1*o]);}}
  out.markings=(out.markings||0)+1;}

 // ---- Speed tables and humps: a gentle band with white triangles on both ramps (a table with a crossing has the stripes instead) --
 for(const t of S.tables){
  const k=TABLE[t.k],w=widthOf(t.r),[dx,dz]=t.d,nx=-dz,nz=dx,b=bucket(...t.p),half=k.top/2,ramp=k.ramp;
  const lift=u=>{const e=Math.abs(u)-half;return e<=0?k.h:e<ramp?k.h*(1-e/ramp):0;};
  const P=(u,v)=>{const x=t.p[0]+dx*u+nx*v,z=t.p[1]+dz*u+nz*v;raise(x,z);return [x,Math.min(roadTop(x,z),under)+.02+lift(u),z];};
  const us=k.top?[-half-ramp,-half,half,half+ramp]:[-ramp,0,ramp];
  // in pieces of about 0.8 m: a table lies in a junction, where the asphalt is a fan of facets, and in two halves it sank through them (22 December 2026)
  const cols=2*Math.ceil(w/1.6);for(let i=0;i<us.length-1;i++){const rows=Math.ceil((us[i+1]-us[i])/.8);for(let m=0;m<rows;m++)for(let n=0;n<cols;n++){const u0=us[i]+(us[i+1]-us[i])*m/rows,u1=us[i]+(us[i+1]-us[i])*(m+1)/rows,v0=w*(n/cols-.5),v1=w*((n+1)/cols-.5);quad(b,P(u0,v0),P(u0,v1),P(u1,v1),P(u1,v0),COLOURS.TABLE);}}
  if(!S.crossings.some(c=>Math.hypot(c.p[0]-t.p[0],c.p[1]-t.p[1])<3))for(const s of [-1,1]){const u=s*(half+ramp/2),x=t.p[0]+dx*u,z=t.p[1]+dz*u;teeth(x,z,[-dx*s,-dz*s],[nx,nz],(w-.6)/2,.7,.85,ramp-.4);}
 }

 // ---- Turning circles: a round asphalt area at the end of a cul-de-sac, with a light kerb -------------------------------------
 // 12 November 2026: the disc used to follow the slope of the ground at the height of the road end. Where the road runs on a bank, as
 // by Lianvannet (1.8 m over the ground), it floated with an open edge, and where the roads in it rose faster than the ground, their
 // kerbs showed through it. Now the disc lies in the plane of its roads (fitted to the road surfaces in it, through the road end), is
 // never below a road or the ground, and where its edge stands over the ground a grass bank runs down at 1:1.5; towards a lake it is
 // a bank of stones at 1:1.2 with boulders along its top, as at a lakeside turning place.
 const vtri=(b,p,q,r,cp,cq,cr)=>{if(!b.p)return;let n=b.n; // a colour per corner, straight into the bucket (a test's stand-in bucket gets none)
 if(n+9>b.p.length){const a=new Float32Array(b.p.length*2),c=new Float32Array(b.p.length*2);a.set(b.p);c.set(b.c);b.p=a;b.c=c;}
  b.p.set(p,n);b.p.set(q,n+3);b.p.set(r,n+6);b.c.set(cp,n);b.c.set(cq,n+3);b.c.set(cr,n+6);b.n=n+9;};
 const linear=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];},GRASS_LIN=linear(ROAD_LOOK.island),STONE=[linear('#a39e91'),linear('#857f72')];
 const jitter=(x,z,k)=>{const n=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return n-Math.floor(n);};
 const stoneAt=(x,z,k)=>{const j=jitter(x,z,0);return [0,1,2].map(i=>(STONE[0][i]*(1-j)+STONE[1][i]*j)*k);};
 const grassAt=(x,z,k)=>{const g=groundColour?groundColour(x,z,[0,0,0]):GRASS_LIN.slice();return [g[0]*k,g[1]*k,g[2]*k];};
 // a boulder: an icosahedron, flattened and pushed in and out a little
 const ICO=(()=>{const t=(1+Math.sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>{const l=Math.hypot(...p);return p.map(c=>c/l);});
  return {v,f:[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]};})();
 function boulder(b,x,y,z,r){const v=ICO.v.map((p,i)=>{const k=r*(.8+.4*jitter(x+i,z,1));return [x+p[0]*k,y+Math.max(-.35,p[1])*k*.68,z+p[2]*k];});
  for(const [i,j,k] of ICO.f){const ny=(v[i][1]+v[j][1]+v[k][1])/3-y,shade=.82+.3*Math.max(0,ny/r);vtri(b,v[i],v[j],v[k],stoneAt(x+i,z,shade),stoneAt(x+j,z,shade),stoneAt(x+k,z,shade));}}
 for(const c of S.turning_circles){
  const [px,pz]=c.p,R=c.rad,y0=roadTop(px,pz),gravel=['gravel','compacted','unpaved'].includes((roads.get(c.r)||{}).surface),b=bucket(px,pz);
  // the plane through the road end that fits the road surfaces within the circle best (least squares on the two slopes)
  let sxx=0,szz=0,sxz=0,sxh=0,szh=0,n=0;
  for(let r=1;r<=R+1;r+=.5)for(let i=0;i<48;i++){const a=i/48*Math.PI*2,dx=Math.cos(a)*r,dz=Math.sin(a)*r,h=surfaceAt(px+dx,pz+dz);if(h===null)continue;
   sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;sxh+=dx*(h-y0);szh+=dz*(h-y0);n++;}
  const det=sxx*szz-sxz*sxz,fit=n>=12&&det>1e-6,shared=turning.find(t=>t.o===c.o),B=shared?shared.B:fit?(sxh*szz-szh*sxz)/det:0,C=shared?shared.C:fit?(szh*sxx-sxh*sxz)/det:0; // the plane road-surface.js keeps the ground under
  const Y=(x,z)=>{let y=y0+B*(x-px)+C*(z-pz);const s=surfaceAt(x,z);if(s!==null&&s>y)y=s;const g=ground(x,z)+.03;if(g>y)y=g;return y+.04;};
  const N=48,radii=[.13,.26,.38,.5,.62,.75,.87,1].map(f=>R*f),ring=r=>Array.from({length:N},(_,i)=>{const a=i/N*Math.PI*2,x=px+Math.cos(a)*r,z=pz+Math.sin(a)*r;return [x,Y(x,z),z];});
  const rings=radii.map(ring),colour=gravel?GRAVEL:ROAD,edge=rings.at(-1);
  // Smoothed: where the disc rides over a road's crest or kerb it would be a zigzag of facets between its vertices. The rise over the plane is
  // spread to the neighbours (the largest of each vertex's neighbours, then their mean), which never lowers a vertex; the rim stays as sampled.
  {const pl=(x,z)=>y0+B*(x-px)+C*(z-pz)+.04,K=rings.length,o=rings.map(r=>r.map(v=>v[1]-pl(v[0],v[2]))),at=(k,i)=>o[Math.max(0,Math.min(K-1,k))][(i+N)%N];
   const dil=o.map((r,k)=>r.map((_,i)=>{let m=-Infinity;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)m=Math.max(m,at(k+a,i+c));return m;}));
   for(let k=0;k<K-1;k++)for(let i=0;i<N;i++){let sum=0;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)sum+=dil[Math.max(0,Math.min(K-1,k+a))][(i+c+N)%N];const v=rings[k][i];v[1]=Math.max(v[1],pl(v[0],v[2])+sum/9);}}
  const kerb=edge.map(([x0,y,z0],i)=>{const a=i/N*Math.PI*2,x=px+Math.cos(a)*(R+.7),z=pz+Math.sin(a)*(R+.7);return [x,Math.max(y-.09,ground(x,z)+.02),z];});
  for(let i=0;i<N;i++){const j=(i+1)%N;tri(b,[px,y0+.03,pz],rings[0][i],rings[0][j],colour);
   for(let k=0;k+1<rings.length;k++)quad(b,rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],colour);
   quad(b,edge[i],edge[j],kerb[j],kerb[i],ROAD_KERB);}
  // the bank below the kerb, where the disc stands over the ground (not where a road leads on: it has its own verge)
  const lakeward=[],foot=kerb.map(([x,y,z],i)=>{const a=i/N*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);
   const wet=lakeAt(x+dx*4,z+dz*4)||lakeAt(x+dx*8,z+dz*8),s=wet?1/1.2:1/1.5;lakeward.push(!!wet);
   if(y-ground(x,z)<.12||surfaceAt(x+dx*.8,z+dz*.8)!==null)return null;
   for(let d=.5;d<=10;d+=.5){const X=x+dx*d,Z=z+dz*d,g=ground(X,Z),yS=y-d*s;if(yS<=g)return [X,g-.04,Z];}
   return [x+dx*10,y-10*s,z+dz*10];});
  for(let i=0;i<N;i++){const j=(i+1)%N,A=foot[i],C=foot[j];if(!A&&!C)continue;
   const a=A||[kerb[i][0],kerb[i][1]-.02,kerb[i][2]],e=C||[kerb[j][0],kerb[j][1]-.02,kerb[j][2]],wet=lakeward[i]||lakeward[j],top=(v,k)=>wet?stoneAt(v[0],v[2],k):grassAt(v[0],v[2],k);
   vtri(b,kerb[i],kerb[j],e,top(kerb[i],1),top(kerb[j],1),top(e,.88));vtri(b,kerb[i],e,a,top(kerb[i],1),top(e,.88),top(a,.88));}
  // boulders along the top of a stone bank, a little more than a car's length apart
  if(lakeward.some(Boolean))for(let i=0;i<N;i+=2){if(!lakeward[i]||!foot[i])continue;const a=i/N*Math.PI*2,x=px+Math.cos(a)*(R+1.3),z=pz+Math.sin(a)*(R+1.3);
   boulder(b,x,Math.max(kerb[i][1]-.45,ground(x,z)),z,.5+.25*jitter(x,z,2));}
  out.turning.push({p:c.p,rad:R,plane:[B,C],foot:foot.filter(Boolean).length,boulders:lakeward.filter((w,i)=>w&&foot[i]&&i%2===0).length});
 }

 // ---- Traffic islands ----------------------------------------------------------------------------------------------------------
 // Raised .12 m with a light kerb wall and a .25 m rim, grass or paving inside; flush ones (f) are white hatching with an outline.
 const subdivide=(a,b,c,fn,max=4)=>{const e=[[a,b],[b,c],[c,a]],l=e.map(([p,q])=>Math.hypot(p[0]-q[0],p[1]-q[1])),m=Math.max(...l);if(m<=max){fn(a,b,c);return;}
  const i=l.indexOf(m),[p,q]=e[i],o=[c,a,b][i],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];subdivide(p,mid,o,fn,max);subdivide(mid,q,o,fn,max);};
 // The top of a traffic island is one even surface, spanned between the roads round it (22 December 2026): it followed whatever lay under it, so where it reached past the carriageway
 // it hung over the hollow between two lanes, or had holes. Every metre of its rim takes the level of the road within a metre and a half, or of the ground where there is none.
 const roadNear=(x,z)=>ground===height||surfaceAt(x,z)!==null;
 function islandTop(poly){const rim=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]),[ux,uz]=unit(c[0]-a[0],c[1]-a[1]),k=Math.max(1,Math.ceil(l));
    for(let j=0;j<k;j++){const x=a[0]+(c[0]-a[0])*j/k,z=a[1]+(c[1]-a[1])*j/k;let y=surfaceAt(x,z);for(const o of [.5,-.5,1,-1,1.5,-1.5])if(y===null)y=surfaceAt(x-uz*o,z+ux*o);rim.push([x,z,y??(ground===height?roadTop(x,z):ground(x,z))]);}}
  return (x,z)=>{let s=0,w=0;for(const [a,b,y] of rim){const q=1/((x-a)**2+(z-b)**2+.05);s+=y*q;w+=q;}return Math.max(s/w,ground(x,z)-.06,(surfaceAt(x,z)??-1e9)-.06);};}
 function raisedIsland(poly,inside,fine=4,base=(x,z)=>surfaceAt(x,z)??roadTop(x,z)){const lift=.12;
  const pts=poly.map(v=>new T.Vector2(v[0],v[1])),Y=(v,l)=>[v[0],base(v[0],v[1])+l,v[1]],b=bucket(poly[0][0],poly[0][1]);
  for(const f of T.ShapeUtils.triangulateShape(pts,[]))subdivide(poly[f[0]],poly[f[1]],poly[f[2]],(p,q,r)=>tri(b,Y(p,lift),Y(q,lift),Y(r,lift),inside),fine);
  for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<.05)continue;
   let [ux,uz]=unit(c[0]-a[0],c[1]-a[1]),nx=-uz,nz=ux;if(!inRing(poly,(a[0]+c[0])/2+nx*.06,(a[1]+c[1])/2+nz*.06)){nx=-nx;nz=-nz;}
   const k=Math.max(1,Math.ceil(len/fine));
   for(let j=0;j<k;j++){const p=[a[0]+(c[0]-a[0])*j/k,a[1]+(c[1]-a[1])*j/k],q=[a[0]+(c[0]-a[0])*(j+1)/k,a[1]+(c[1]-a[1])*(j+1)/k],pi=[p[0]+nx*.25,p[1]+nz*.25],qi=[q[0]+nx*.25,q[1]+nz*.25];
    quad(b,[p[0],Math.min(Y(p,-.03)[1],ground(...p)),p[1]],[q[0],Math.min(Y(q,-.03)[1],ground(...q)),q[1]],Y(q,lift),Y(p,lift),KERB);
    quad(b,Y(p,lift+.005),Y(q,lift+.005),Y(qi,lift+.005),Y(pi,lift+.005),'#dedcd3');}}}
 // Hatching is painted on asphalt. Where the carriageways either side leave a gap in the middle of it, with a kerb and a strip of lawn, or snow, under the stripes, that is paved first
 // (later on 23 December 2026).
 function paintedIsland(poly){
  const pieces=[];if(ground!==height){const pts=poly.map(v=>new T.Vector2(v[0],v[1]));for(const f of T.ShapeUtils.triangulateShape(pts,[]))subdivide(poly[f[0]],poly[f[1]],poly[f[2]],(p,q,r)=>pieces.push([p,q,r]),1);}
  const level=islandTop(poly),gap=pieces.some(t=>t.some(([x,z])=>asphaltAt(x,z,surfaceAt(x,z)??level(x,z))===null)),long=gap?1:6,
   // One of the two may lie higher than the other: the paving comes down from it at a slope of not more than .4, and where it ends above the other it has an edge.
   high=gap?[...new Map(pieces.flat().map(v=>[v.join(),v])).values()].map(([x,z])=>[x,z,surfaceAt(x,z)??level(x,z)]):[],seen=new Map(),
   paved=(x,z)=>{const at=x+','+z;let y=seen.get(at);if(y===undefined){y=surfaceAt(x,z)??-1e9;for(const [a,c,h] of high)if(h>y){const k=h-.4*Math.max(0,Math.hypot(a-x,c-z)-.75);if(k>y)y=k;}seen.set(at,y);}return y+.05;};
  const b=bucket(poly[0][0],poly[0][1]),P=gap?v=>[v[0],paved(v[0],v[1])+.045,v[1]]:v=>[v[0],roadTop(v[0],v[1])+MARK,v[1]],size=Math.abs(poly.reduce((s,v,i)=>{const w=poly[(i+1)%poly.length];return s+v[0]*w[1]-w[0]*v[1];},0))/2;
  if(gap){for(const t of pieces)tri(b,...t.map(([x,z])=>[x,paved(x,z),z]),ROAD_LOOK.asphalt);
   for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]),k=Math.max(1,Math.ceil(l)),at=j=>[a[0]+(c[0]-a[0])*j/k,a[1]+(c[1]-a[1])*j/k];for(let j=0;j<k;j++){const [p,q]=[at(j),at(j+1)],[y,h]=[paved(...p),paved(...q)],low=v=>Math.min(ground(...v),...[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].map(([u,w])=>surfaceAt(v[0]+u,v[1]+w)??1e9))-.05;
     quad(b,[p[0],low(p),p[1]],[q[0],low(q),q[1]],[q[0],h,q[1]],[p[0],y,p[1]],ROAD_LOOK.asphalt);}}}
  for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]),[ux,uz]=unit(c[0]-a[0],c[1]-a[1]);
   for(let d=0;d<len;d+=long){const e=Math.min(len,d+long),p=[a[0]+ux*d,a[1]+uz*d],q=[a[0]+ux*e,a[1]+uz*e];quad(b,P([p[0]-uz*.1,p[1]+ux*.1]),P([p[0]+uz*.1,p[1]-ux*.1]),P([q[0]+uz*.1,q[1]-ux*.1]),P([q[0]-uz*.1,q[1]+ux*.1]),WHITE);}}
  if(size<6)return; // a flush island of a few square metres: only its outline, there is no room for hatching (22 December 2026)
  // Hatching at 45°: chords of the polygon along each hatch line, .35 m stripes every 1.2 m.
  const s2=Math.SQRT1_2,cs=poly.map(v=>v[0]*s2-v[1]*s2),lo=Math.min(...cs),hi=Math.max(...cs);
  for(let c=lo+.8;c<hi-.4;c+=1.2){const xs=[];for(let i=0;i<poly.length;i++){const a=poly[i],e=poly[(i+1)%poly.length],ca=a[0]*s2-a[1]*s2,ce=e[0]*s2-e[1]*s2;if((ca>c)!==(ce>c)){const f=(c-ca)/(ce-ca),x=a[0]+(e[0]-a[0])*f,z=a[1]+(e[1]-a[1])*f;xs.push([x,z,x*s2+z*s2]);}}
   xs.sort((p,q)=>p[2]-q[2]);
   for(let i=0;i+1<xs.length;i+=2){const p=xs[i],q=xs[i+1],len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<.6)continue;const [ux,uz]=unit(q[0]-p[0],q[1]-p[1]),a=[p[0]+ux*.25,p[1]+uz*.25],e=[q[0]-ux*.25,q[1]-uz*.25];
    const k=Math.max(1,Math.ceil(len/Math.min(4,long)));for(let j=0;j<k;j++){const f0=j/k,f1=(j+1)/k,m=[a[0]+(e[0]-a[0])*f0,a[1]+(e[1]-a[1])*f0],n=[a[0]+(e[0]-a[0])*f1,a[1]+(e[1]-a[1])*f1];
     quad(b,P([m[0]-uz*.17,m[1]+ux*.17]),P([m[0]+uz*.17,m[1]-ux*.17]),P([n[0]+uz*.17,n[1]-ux*.17]),P([n[0]-uz*.17,n[1]+ux*.17]),WHITE);}}}}
 for(const i of S.islands){const n=i.p.length,cx=i.p.reduce((v,q)=>v+q[0],0)/n,cz=i.p.reduce((v,q)=>v+q[1],0)/n;
  if(Math.max(...i.p.map(q=>Math.hypot(q[0]-cx,q[1]-cz)))<4&&![[0,0],[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]].some(([dx,dz])=>roadNear(cx+dx,cz+dz)))continue; // a small one with none of the drawn roads beside it: a kerb left over in the lawn
  if(i.f)paintedIsland(i.p);else raisedIsland(i.p,i.s==='paving_stones'?PAVING:i.s==='cobblestone'?'#a9a59a':GRASS,1.5,islandTop(i.p));out.islands.push({p:i.p,flush:!!i.f});}
 // Roundabouts: a kerbed, grass-topped island in the middle of every circle wide enough (add-street-details.py has the rings).
 for(const r of S.roundabouts||[]){const w=widthOf(r.r),ri=r.rad-w/2-KERB_BAND-.25,n=Math.max(48,Math.round(ri*8)); // round: a point every 0.8 m of the rim (12 to 17 points made the islands look polygonal)if(ri<1.6)continue;
  raisedIsland(Array.from({length:n},(_,i)=>[r.p[0]+Math.cos(i/n*Math.PI*2)*ri,r.p[1]+Math.sin(i/n*Math.PI*2)*ri]),GRASS);out.central.push({p:r.p,rad:ri});}

 // ---- Sidewalks and gang- og sykkelvei ------------------------------------------------------------------------------------------
 // On a level bed of their own with a grass bank on the downhill side (path-bed.js).
 const tint=new T.Color(),bank=(x,z)=>{const c=grassAt(x,z,.95);return '#'+tint.setRGB(...c.map(v=>Math.round(v*48)/48)).getHexString();};
 const aim=crossingNear(S),strip=(p,width,colour,lift)=>layPath({p,width,colour,lift,ground,bucket,quad,bank,road:surfaceAt,aim,note:out.beds.note});
 // A short piece of cycleway between a pavement and a crossing is paved like the pavement: one even surface, as the photos show at Munkvoll.
 const pavements=S.paths.filter(p=>p.t==='sidewalk'),joins=v=>pavements.some(q=>q.p.slice(1).some((b,i)=>projectPoint(v,q.p[i],b).distance<1)),lengthOf=p=>p.reduce((l,v,i)=>i?l+Math.hypot(v[0]-p[i-1][0],v[1]-p[i-1][1]):0,0);
 for(const p of S.paths){const width=PATH_WIDTH[p.t]||2.2;
  for(const line of fitPath(p.p,width/2,index)){strip(line,width,SURFACE[p.s]||PATH_COLOUR[p.t==='cycleway'&&lengthOf(p.p)<12&&(joins(p.p[0])||joins(p.p.at(-1)))?'sidewalk':p.t],PATH_LIFT[p.t]);for(let i=0;i<line.length-1;i++)out.paths.push([line[i],line[i+1],width]);}}

 // ---- Street lamps: a grey pole with an arm over the road side and a lamp head --------------------------------------------------
 // A lamp that OSM puts on a carriageway (or its kerb) stands on the verge instead, at half a road + kerb band + .4 m.
 for(const [ox,oz] of S.lamps){let x=ox,z=oz;
  for(let pass=0;pass<3;pass++){let moved=false;
   for(const [a,b,w] of index.near(x,z,10)){const pr=projectPoint([x,z],a,b),min=w/2+KERB_BAND+.4;if(pr.distance>=min)continue;moved=true;
    const [ux,uz]=pr.distance>.01?unit(x-pr.x,z-pr.z):unit(-(b[1]-a[1]),b[0]-a[0]);x+=ux*(min-pr.distance);z+=uz*(min-pr.distance);}
   if(!moved)break;}
  let near=null;for(const [a,b,w] of index.near(x,z,20)){const pr=projectPoint([x,z],a,b);if(pr.distance<16&&(!near||pr.distance<near.distance))near=pr;}
  const y=ground(x,z),b=bucket(x,z),H=7.6;pole(b,x,z,y,H,.1,.06,POLE);
  if(near){const [ax,az]=unit(near.x-x,near.z-z),angle=Math.atan2(-az,ax),ex=x+ax*2,ez=z+az*2,py=y+H-.1,lx=-az*.14,lz=ax*.14;
   // The arm reaches 2 m out over the verge; the head hangs at its end with a pale plate underneath.
   box(b,x+ax,py,z+az,2,.08,.08,POLE,angle);box(b,ex,py-.06,ez,.9,.14,.34,'#6d777b',angle);
   quad(b,[ex-ax*.4-lx,py-.14,ez-az*.4-lz],[ex+ax*.4-lx,py-.14,ez+az*.4-lz],[ex+ax*.4+lx,py-.14,ez+az*.4+lz],[ex-ax*.4+lx,py-.14,ez-az*.4+lz],'#f7f1cb');}
  else box(b,x,y+H+.08,z,.34,.16,.34,'#6d777b'); // beside nothing but a car park or a path: a lamp head on the pole
  out.lamps.push([x,z]);}
 return out;
}
