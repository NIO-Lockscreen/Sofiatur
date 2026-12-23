// The buildings as measured from the air (dist/measured.js, docs/measured-buildings.md): every record fits its footprint, the roofs stand where the survey has them, and a
// building without a usable record keeps its old look.
import assert from 'node:assert/strict';import fs from 'node:fs';
import {measuredBuilding,runIn,inside} from './dist/measured.js';
const data=JSON.parse(fs.readFileSync('dist/map.json','utf8')),byId=new Map(data.buildings.map(b=>[String(b.id),b]));
const area=p=>Math.abs(p.reduce((s,a,i)=>{const c=p[(i+1)%p.length];return s+a[0]*c[1]-c[0]*a[1];},0)/2),near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m}: ${a} is not ${b}`);

// ---- the format, on a 10 x 20 m house ----
const box=[[0,0],[10,0],[10,20],[0,20]];
{
 const flat=measuredBuilding([0,[0,65]],box);assert.equal(flat.parts.length,1);near(flat.parts[0].top([5,5]),6.5,1e-9,'flat roof');assert.equal(flat.parts[0].shape,'flat');
 // ridge along z in the middle, 6 m, eaves 3 and 4 m
 const gable=measuredBuilding([0,[2,0,50,60,30,40]],box).parts[0];near(gable.top([5,3]),6,1e-9,'ridge');near(gable.top([0,3]),3,1e-9,'low eave');near(gable.top([10,3]),4,1e-9,'other eave');near(gable.top([5,0]),6,1e-9,'the gable reaches the ridge');near(gable.h,3,1e-9,'the lower eave carries the roof');
 // the ridge the other way round
 const cross=measuredBuilding([0,[2,1,25,60,30,30]],box).parts[0];near(cross.top([1,5]),6,1e-9,'ridge a quarter of the way');near(cross.top([1,20]),3,1e-9,'far eave');
 // a hip at the high end only, 4 m in
 const hip=measuredBuilding([0,[3,0,50,60,30,30,0,40]],box).parts[0];near(hip.top([5,20]),3,1e-9,'the hipped end comes down to the eaves');near(hip.top([5,16]),6,1e-9,'the ridge starts 4 m in');near(hip.top([5,0]),6,1e-9,'the other end is a gable');
 const shed=measuredBuilding([0,[1,0,100,40,25,40]],box).parts[0];near(shed.top([0,9]),2.5,1e-9,'single slope, low');near(shed.top([10,9]),4,1e-9,'single slope, high');
 // turned a quarter: the same house
 const turned=measuredBuilding([90,[2,1,50,60,30,40]],box).parts[0];assert.ok([[0,3],[5,3],[10,3]].every(v=>Number.isFinite(turned.top(v))));near(turned.top([5,3]),6,1e-6,'turned axes');
 // two parts, cut across at 12 m: the first leaf is the part between the two crossings on the way round the footprint (the far 8 m), the second the rest
 const two=measuredBuilding([0,[1,200,0,[2,1,50,80,50,50],[2,0,50,45,28,28]]],box);assert.equal(two.parts.length,2);near(two.parts.reduce((s,q)=>s+q.area,0),200,1e-6,'the parts cover the house');near(two.walls.reduce((s,w)=>s+Math.hypot(w.c[0]-w.a[0],w.c[1]-w.a[1]),0),60,1e-6,'the walls go once round it');
 const [high,low]=two.parts[0].R>two.parts[1].R?two.parts:[two.parts[1],two.parts[0]],i=low.tag.indexOf(-1),d=runIn(low,i,two.parts);assert.ok(d===0||d>0);
 near(high.area,80,1e-6,'the first leaf is the far end');near(low.area,120,1e-6,'the second the rest');assert.ok(two.parts.includes(two.main));assert.deepEqual(two.walls.map(w=>w.edge),two.walls.map(w=>w.edge).slice().sort((a,b)=>a-b),'walls in the order of the footprint');
 // lifted where the game's hills would reach the eaves
 near(measuredBuilding([0,[2,0,50,60,30,40]],box,()=>1.5).parts[0].top([5,3]),7.5,1e-9,'the whole roof is lifted');
 // nothing usable: the caller falls back
 assert.equal(measuredBuilding(undefined,box),null);assert.equal(measuredBuilding([0,[0,9999,0,[0,30],[0,30]]],box),null,'a cut beside the footprint');assert.equal(measuredBuilding([0,[0,-499,0,[0,30],[0,30]]],box),null,'a sliver');
}

// ---- every record of the map ----
let used=0,refused=0,parts=0,shapes={},agree=0,tagged=0;
for(const [id,record] of Object.entries(data.measured)){
 const b=byId.get(id);assert.ok(b,'a building of the map: '+id);const p=b.p.slice(0,-1),m=measuredBuilding(record,p);if(!m){refused++;continue;}used++;parts+=m.parts.length;
 near(m.parts.reduce((s,q)=>s+q.area,0),area(p),area(p)*.02+.2,'area of '+id);
 near(m.walls.reduce((s,w)=>s+Math.hypot(w.c[0]-w.a[0],w.c[1]-w.a[1]),0),p.reduce((s,a,i)=>{const c=p[(i+1)%p.length];return s+Math.hypot(c[0]-a[0],c[1]-a[1]);},0),.5,'walls of '+id);
 for(const q of m.parts){shapes[q.shape]=(shapes[q.shape]||0)+1;assert.ok(q.R<60&&q.R>-10&&q.h<=q.R+1e-9,'height of '+id+' '+q.R); // blocks step down the hillsides, up to 9 m below their own uphill ground
  for(const v of q.p){const h=q.top(v);assert.ok(Number.isFinite(h)&&h<=q.R+.02&&h>=q.h-.06,'roof over a corner of '+id+': '+h+' in '+q.h+'..'+q.R);}}
 assert.ok(Math.max(...m.parts.map(q=>q.R))>=-2,'some of '+id+' stands above its uphill ground'); // the lowest are garages dug into a slope, measured a little under the bank behind them; the game lifts the roof clear of it
 for(const c of m.chimneys)assert.ok(c.h>=.6&&c.h<3&&inside(p,c.x,c.z),'chimney of '+id);
 const shape=b.t['roof:shape'];if((shape==='gabled'||shape==='hipped')&&m.parts.length===1){tagged++;if(m.main.shape===shape)agree++;}
}
assert.ok(used>5000&&refused<=10, // the refused have a part too thin to build and keep the older look
 'records in use '+used+', refused '+refused);
assert.ok(agree/tagged>.93,`roof shapes that OpenStreetMap also has agree: ${agree} of ${tagged}`);
assert.ok(shapes.gabled>shapes.flat&&shapes.hipped>40&&shapes.skillion>100&&shapes.flat>500,JSON.stringify(shapes));
assert.ok(JSON.stringify(data.measured).length<340000,'the download stays small');

// ---- the houses photographed from the county roads (docs/building-references.md): on the map, with a source, and the colours arrive at the wall ----
{
 const {buildingStyles}=await import('./dist/building-details.js'),{lookFor,kindOf}=await import('./dist/house-looks.js'),refs=fs.readFileSync('docs/building-references.md','utf8');
 const seen=Object.entries(buildingStyles).filter(([,s])=>/^vegbilder-2025-07-14-[bk]/.test(s.source));assert.ok(seen.length>=55,'houses from the road photos: '+seen.length);
 for(const [id,s] of seen){const b=byId.get(id);assert.ok(b,'on the map: '+id);const l=lookFor({id,t:b.t,style:s,kind:kindOf(b.t,100,false),area:100});assert.equal(l.wall,s.wall);assert.equal(l.roof,s.roof);
  assert.ok(/^1606742|^1606741/.test(id)||refs.includes(`${id}: \`${s.wall}\`, \`${s.roof}\``),'written down with its photo: '+id);}
}

// ---- source and licence ----
const doc=fs.readFileSync('docs/measured-buildings.md','utf8');assert.match(doc,/Kartverket/);assert.match(doc,/CC BY 4\.0/);assert.match(doc,/NDH Trondheim 30pkt 2022/);
assert.match(fs.readFileSync('dist/index.html','utf8'),/id="about"[^>]*>[^<]*Kartverket/,'credited in the game');
assert.match(fs.readFileSync('add-measured-roofs.py','utf8'),/hoydedata\.no/);
console.log(`Measured buildings: ${used} (${refused} refused), ${parts} parts ${JSON.stringify(shapes)}, ${agree} of ${tagged} tagged roof shapes agree: OK`);
