import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.js';
import {createRoadSurface} from './dist/road-surface.js';
import {createDrivingLines} from './dist/driving-line.js';
// The seams between the roads and what lies beside them (22 December 2026): the ground never shows through a road, there is no gap between two junctions, the ground between
// two lanes is level, no kerb lies across another road's asphalt, car parks lie on the ground as it is drawn, lay-bys are asphalt, and the lanes at Munkvoll are the real ones.
const data=JSON.parse(fs.readFileSync('dist/map.json','utf8')),t=data.terrain;
const height=(x,z)=>{const a=Math.max(0,Math.min(t.nx-1.001,(x-t.x0)/t.step)),b=Math.max(0,Math.min(t.nz-1.001,(z-t.z0)/t.step)),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,h=t.heights;return 160+(((h[j*t.nx+i]*(1-u)+h[j*t.nx+i+1]*u)*(1-v)+(h[(j+1)*t.nx+i]*(1-u)+h[(j+1)*t.nx+i+1]*u)*v)-160)*1.45;};
const surface=createRoadSurface(data.roads,height,data),geo=surface.geometry;

// 1. Along every road that can be driven: its asphalt and kerbs lie over the ground everywhere, and the carriageway has no holes.
{const driven=new Set();for(const e of data.edges)for(const n of e.path)driven.add(data.nodes[n]+'');
 const onMap=(x,z)=>x>t.x0&&x<t.x0+(t.nx-1)*t.step&&z>t.z0&&z<t.z0+(t.nz-1)*t.step; // beyond it no ground is drawn
 let points=0,over=0,holes=0,worst='',hole='';
 for(const r of geo.roads){if(r.bridge||!r.pts||!r.road.p.some(p=>driven.has(p+'')))continue;for(let i=0;i+1<r.pts.length;i++){const [ax,az]=r.pts[i],[bx,bz]=r.pts[i+1],L=Math.hypot(bx-ax,bz-az);if(!L)continue;const nx=-(bz-az)/L,nz=(bx-ax)/L;
   for(let d=0;d<L;d+=.7)for(let o=-r.hw-.6;o<=r.hw+.61;o+=.4){const x=ax+(bx-ax)*d/L+nx*o,z=az+(bz-az)*d/L+nz*o;if(!onMap(x,z))continue;const h=surface.heightAt(x,z);points++;
    if(h===null){if(Math.abs(o)<r.hw-.1){holes++;hole||=`${r.road.name||r.road.id} (${x.toFixed(1)},${z.toFixed(1)})`;}continue;}
    if(surface.meshAt(x,z)>h+.01){over++;worst+=`${r.road.name||r.road.id} (${x.toFixed(1)},${z.toFixed(1)}): ${(surface.meshAt(x,z)-h).toFixed(2)} m, ${o.toFixed(1)} from the middle; `;}}}}
 assert.ok(over<=5,`the ground shows through at ${over} of ${points} points: ${worst.slice(0,400)}`); // three single points at kerbs, under 10 cm; there were 187 beforeassert.ok(holes<=15,`${holes} points without asphalt, first ${hole}`); // the few left are notches of a hand's breadth where a narrow side road meets a kerb at a sharp angle
 console.log(`${points} points on the drivable roads: ${over} under the ground, ${holes} in a notch at the edge: OK`);}

// 2. Between the two halves of a main road at a roundabout the ground is a level splitter island, not a hollow (0.49 m deep on average before). Measured in the middle, every 5 m, where they are 2.5 to 8 m apart.
{const halves=data.roads.filter(r=>(r.type==='tertiary'||r.type==='secondary')&&r.width<4.7&&r.p.length>1);let n=0,sum=0,deep=0;const spots=[];
 for(const r of halves)for(let i=1;i<r.p.length;i++){const [ax,az]=r.p[i-1],[bx,bz]=r.p[i],l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l;
  for(let s=2.5;s<l;s+=5)for(const o of [1,-1]){const at=d=>[ax+ux*s-uz*o*(r.width/2+.6+d),az+uz*s+ux*o*(r.width/2+.6+d)];let gap=0;for(let d=1;d<8;d+=.25)if(surface.heightAt(...at(d))!==null){gap=d;break;}if(gap<2.5)continue;
   const far=halves.some(q=>q!==r&&q.p.some((b,k)=>{if(!k)return false;const a=q.p[k-1],p=at(gap+q.width/2),L2=(b[0]-a[0])**2+(b[1]-a[1])**2,t=Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/L2));return Math.hypot(p[0]-a[0]-(b[0]-a[0])*t,p[1]-a[1]-(b[1]-a[1])*t)<1.5;}));if(!far)continue;
   const m=at(gap/2),near=surface.heightAt(...at(-1.5)),other=surface.heightAt(...at(gap+.7));if(near===null||other===null||Math.abs(near-other)>1.2)continue;const drop=(near+other)/2-surface.groundTop(...m);n++;sum+=drop;if(drop>.6)deep++;spots.push([drop.toFixed(2),...m.map(Math.round)]);}}
 spots.sort((a,b)=>b[0]-a[0]);assert.ok(n>20,`${n} places`);assert.ok(sum/n<.2&&deep/n<.1,`${n} places on splitter islands: on average ${(sum/n).toFixed(2)} m under the asphalt beside them, ${deep} more than 0.6 m; worst ${spots.slice(0,6).join(' | ')}`);
 console.log(`${n} places on splitter islands: ${(sum/n).toFixed(2)} m under the asphalt beside them on average, ${deep} more than 0.6 m: OK`);}

// 3. A kerb that lay across another road's asphalt is covered: seen from above there is asphalt.
{assert.ok(surface.mended>1000,`${surface.mended} pieces of kerb covered`);const at=(x,z)=>{let best=null;for(const q of [...surface.quads,...surface.extra]){if(Math.abs(q.x-x)>40||Math.abs(q.z-z)>40)continue;const c=q.corners;for(const [a,b,d] of c.length>3?[[0,1,2],[0,2,3]]:[[0,1,2]]){const A=c[a],B=c[b],C=c[d],k=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(k)<1e-9)continue;const u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/k,v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/k,w=1-u-v;if(u<0||v<0||w<0)continue;const y=u*A[1]+v*B[1]+w*C[1];if(!best||y>best.y)best={y,kerb:q.kerb};}}return best;};
 let kerbs=0,seen=0;for(let x=1036;x<1042;x+=.5)for(let z=131;z<137;z+=.5){const top=at(x,z);if(top){seen++;if(top.kerb)kerbs++;}}
 assert.ok(seen>60&&kerbs/seen<.35,`${kerbs} of ${seen} points are kerb where two streets run together`);
 console.log(`${surface.mended} pieces of kerb across another carriageway or along an aisle in a car park covered with asphalt: OK`);}

// 4. A car park lies on the ground as it is drawn: every corner on it, the whole outline covered.
{const area=p=>Math.abs(p.reduce((s,v,i)=>{const w=p[(i+1)%p.length];return s+v[0]*w[1]-w[0]*v[1];},0))/2;let lots=0,pieces=0;
 for(const a of data.areas.filter(a=>a.type==='parking')){const p=a.p.slice();if(p[0]+''===p.at(-1)+'')p.pop();let mesh=0,off=0;surface.onGround(T,p,[],(a1,b1,c1)=>{const v=[a1,b1,c1];pieces++;mesh+=area(v.map(q=>[q[0],q[2]]));for(const [x,y,z] of v)off=Math.max(off,y-surface.groundTop(x,z));});
  assert.ok(mesh>=area(p)*.999,`${a.osm}: ${mesh.toFixed(0)} of ${area(p).toFixed(0)} m2 covered`);assert.ok(off<.02,`${a.osm} stands ${off.toFixed(3)} m over the ground`);lots++;}
 console.log(`${lots} car parks on the drawn ground, ${pieces} pieces: OK`);}
// All the mapped car parks, also those whose outline touches a road (25 of the 47 in `roadside` were left out until 22 December 2026): their asphalt is over the grass
// everywhere, and passes under the roads that cross them.
{const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,az]=p[j],[bx,bz]=p[i];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c;}return c;};let n=0,bare=0,low=0,onRoad=0,over=0,worst=0;const lots=[...data.areas.filter(a=>a.type==='parking'),...data.roadside.parking];
 for(const l of lots){const p=l.p.slice();if(p[0]+''===p.at(-1)+'')p.pop();const tris=[];surface.carPark(T,p,.07,(a,b,c)=>tris.push([a,b,c]));const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
  for(let x=Math.min(...xs)+.013;x<=Math.max(...xs);x+=1)for(let z=Math.min(...zs)+.017;z<=Math.max(...zs);z+=1){if(!inPoly(p,x,z))continue;n++;let y=null;
   for(const [a,b,c] of tris){const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-9)continue;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;if(u<0||v<0||u+v>1)continue;const h=u*a[1]+v*b[1]+(1-u-v)*c[1];if(y===null||h>y)y=h;}
   const road=surface.heightAt(x,z);if(road!==null){onRoad++;if(y!==null&&y>road+.004){over++;worst=Math.max(worst,y-road);}}else if(y===null)bare++;else if(y<surface.groundTop(x,z)-.001)low++;}}
 assert.equal(lots.length,56);assert.ok(bare<=n*.001,`${bare} of ${n} points in the car parks without asphalt`);assert.equal(low,0,`${low} points under the ground`);
 assert.ok(over<=onRoad*.02&&worst<.05,`the asphalt of a car park over a road at ${over} of ${onRoad} points, by ${worst.toFixed(3)} m at most`);
 console.log(`${lots.length} car parks, ${n} points: ${bare} without asphalt, none under the ground, ${over} of ${onRoad} on a road over it (${worst.toFixed(2)} m at most): OK`);}

// 5. Lay-bys: the five drop-off pockets along Dalgårdvegen (OSM parking=street_side) and the one on Bøckmans veg east of the lights (laser terrain model: the north kerb stands
// 2.7 to 2.8 m further out from x=1608 to 1670). Asphalt level with the road, and nothing else is put there.
{assert.equal(geo.bays.length,6);const segments=geo.roadSegments();for(const b of geo.bays){assert.ok(b.d>1.9&&b.d<2.9,`${b.d.toFixed(2)} m deep`);const [p,q]=b.full;
  for(const f of [.1,.5,.9]){const at=o=>surface.heightAt(p.x+(q.x-p.x)*f+p.nx*(b.hw+o),p.z+(q.z-p.z)*f+p.nz*(b.hw+o)),y=at(-.6);for(const o of [.3,b.d/2,b.d-.2])assert.ok(at(o)!==null&&Math.abs(at(o)-y)<.08,`asphalt level with the road in the lay-by at (${p.x.toFixed(0)},${p.z.toFixed(0)})`);}
  assert.ok(segments.some(([a,,w])=>w===b.d&&Math.hypot(a[0]-p.x,a[1]-p.z)<b.hw+b.d),'counts as road for what is put beside the roads');}
 const north=geo.bays.find(b=>b.full[0].x>1600);assert.ok(north&&north.full[0].x>1606&&north.full[0].x<1616&&north.full[1].x>1660&&north.full[1].x<1672&&north.full[0].nz<0);console.log('6 lay-bys, asphalt level with the road: OK');}

// 6. The lights at Munkvoll: three equal lanes west of them, 9.6 m from kerb to kerb (laser terrain model 9.3 to 10.0 m; road photos of July 2025: straight on in the middle,
// right turn beside the kerb), an ordinary road east of them, and the car keeps to the lane for the right turn that its trip needs.
{const west=data.roads.find(r=>r.id==='1099493496w'),east=data.roads.find(r=>r.id==='1099493496'),lights=data.nodes['91783986'];
 assert.deepEqual(west.lanes,[2,1]);assert.equal(west.width,9.6);assert.deepEqual(west.p.at(-1),lights);assert.deepEqual(east.p[0],lights);assert.ok(east.width>5.9&&east.width<6.4&&!east.lanes);
 const marks=data.street.markings,arrows=marks.filter(m=>m.k==='arrow'&&m.r==='1099493496w');assert.equal(arrows.filter(m=>m.t==='ahead').length,2);assert.equal(arrows.filter(m=>m.t==='right').length,2);
 for(const m of arrows)assert.ok(m.t==='ahead'?Math.abs(m.v)<.2:Math.abs(m.v-3.2)<.2,'each arrow in the middle of its lane');
 for(const m of marks.filter(m=>m.k==='dash'&&m.r==='1099493496w'))assert.ok(Math.abs(Math.abs(m.v)-1.6)<.05,'dashes between the lanes');
 const signal=data.street.traffic_signals.find(g=>g.r==='1099493496w');assert.ok(signal,'the stop line lies on the three-lane part');
 const adjacency=new Map();for(const e of data.edges){if(!adjacency.has(e.from))adjacency.set(e.from,[]);adjacency.get(e.from).push(e);}
 const lines=createDrivingLines({data,roadLine:p=>geo.edgeLine(p),carHeight:(x,z)=>surface.heightAt(x,z)??height(x,z),surfaceTop:null,adjacency,centred:()=>false});
 const edge=data.edges.find(e=>e.from==='246566774'&&e.to==='91783986'),before=data.edges.find(e=>e.to==='246566774'&&e.from!=='91783986'),L=lines.line(before,edge),dx=lights[0]-west.p[0][0],dz=lights[1]-west.p[0][1],l=Math.hypot(dx,dz),off=[];
 for(let i=0;i<L.n;i++){const x=L.x[i]-west.p[0][0],z=L.z[i]-west.p[0][1],s=(x*dx+z*dz)/l;if(s>l*.45&&s<l*.75)off.push((z*dx-x*dz)/l);}
 assert.ok(off.length>5&&off.every(v=>v>2.6&&v<3.9),`in the right-hand lane (${Math.min(...off).toFixed(2)} to ${Math.max(...off).toFixed(2)} m right of the middle)`);
 console.log(`Munkvoll: three lanes, arrows, stop line, and the car ${off[0].toFixed(1)} m right of the middle, in the lane for the right turn: OK`);}
